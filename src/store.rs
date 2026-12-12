//! Save data: one profile per child, each with a difficulty level and a
//! sticker collection, persisted as a small JSON file.
//!
//! A JSON file rather than SQLite because the whole dataset is two profiles
//! and a handful of counters. Writes go to a temp file that is then renamed
//! over the real one, so a crash mid-write can never leave a half-written
//! save behind (rename is atomic on the same filesystem).

use std::collections::BTreeMap;
use std::io;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

/// The two player profiles. The front end draws each as a dinosaur avatar in
/// that colour, so no reading is needed to pick one.
pub const PROFILE_IDS: [&str; 2] = ["green", "orange"];

/// Stop a stuck finger (or a curious 5-year-old with curl) growing a counter forever.
pub const MAX_STICKERS_PER_DINO: u32 = 999;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Level {
    #[default]
    Easy,
    Hard,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Profile {
    pub id: String,
    #[serde(default)]
    pub level: Level,
    /// Dino id -> how many times that sticker has been won.
    #[serde(default)]
    pub stickers: BTreeMap<String, u32>,
}

impl Profile {
    fn new(id: &str, level: Level) -> Self {
        Self {
            id: id.to_owned(),
            level,
            stickers: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SaveData {
    pub profiles: Vec<Profile>,
}

impl SaveData {
    /// Make sure every known profile exists, keeping existing ones as they are.
    /// Lets an older or hand-edited save file keep working.
    fn fill_missing_profiles(&mut self) {
        for (i, id) in PROFILE_IDS.iter().enumerate() {
            if !self.profiles.iter().any(|p| p.id == *id) {
                // Default: first profile on easy (the toddler), second on hard.
                let level = if i == 0 { Level::Easy } else { Level::Hard };
                self.profiles.push(Profile::new(id, level));
            }
        }
        self.profiles
            .retain(|p| PROFILE_IDS.contains(&p.id.as_str()));
        self.profiles
            .sort_by_key(|p| PROFILE_IDS.iter().position(|id| *id == p.id));
    }
}

#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    #[error("unknown profile `{0}`")]
    UnknownProfile(String),
    #[error("invalid dino id `{0}`")]
    InvalidDino(String),
    #[error("save file {path}: {source}")]
    Io {
        path: PathBuf,
        #[source]
        source: io::Error,
    },
    #[error("save file {path} is not valid JSON: {source}")]
    Corrupt {
        path: PathBuf,
        #[source]
        source: serde_json::Error,
    },
}

#[derive(Debug)]
pub struct Store {
    path: PathBuf,
    data: SaveData,
}

impl Store {
    /// Load the save file, or start fresh if it doesn't exist yet.
    ///
    /// A file that exists but can't be parsed is an error rather than being
    /// silently replaced: it holds the kids' stickers.
    pub fn load(path: impl Into<PathBuf>) -> Result<Self, StoreError> {
        let path = path.into();
        let mut data = match std::fs::read(&path) {
            Ok(bytes) => serde_json::from_slice(&bytes).map_err(|source| StoreError::Corrupt {
                path: path.clone(),
                source,
            })?,
            Err(e) if e.kind() == io::ErrorKind::NotFound => SaveData { profiles: vec![] },
            Err(source) => return Err(StoreError::Io { path, source }),
        };
        data.fill_missing_profiles();
        Ok(Self { path, data })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }

    pub fn profiles(&self) -> &[Profile] {
        &self.data.profiles
    }

    pub fn set_level(&mut self, id: &str, level: Level) -> Result<Profile, StoreError> {
        self.update(id, |p| p.level = level)
    }

    pub fn add_sticker(&mut self, id: &str, dino: &str) -> Result<Profile, StoreError> {
        if !is_valid_dino_id(dino) {
            return Err(StoreError::InvalidDino(dino.to_owned()));
        }
        self.update(id, |p| {
            let n = p.stickers.entry(dino.to_owned()).or_insert(0);
            *n = (*n + 1).min(MAX_STICKERS_PER_DINO);
        })
    }

    /// Apply `change` to a copy, write it to disk, and only then keep it in
    /// memory, so memory and disk never disagree after a failed write.
    fn update(
        &mut self,
        id: &str,
        change: impl FnOnce(&mut Profile),
    ) -> Result<Profile, StoreError> {
        let mut next = self.data.clone();
        let profile = next
            .profiles
            .iter_mut()
            .find(|p| p.id == id)
            .ok_or_else(|| StoreError::UnknownProfile(id.to_owned()))?;
        change(profile);
        let updated = profile.clone();
        self.write(&next)?;
        self.data = next;
        Ok(updated)
    }

    fn write(&self, data: &SaveData) -> Result<(), StoreError> {
        let io_err = |source| StoreError::Io {
            path: self.path.clone(),
            source,
        };
        let json = serde_json::to_vec_pretty(data).expect("save data always serialises");
        let mut tmp = self.path.clone().into_os_string();
        tmp.push(".tmp");
        std::fs::write(&tmp, json).map_err(io_err)?;
        std::fs::rename(&tmp, &self.path).map_err(io_err)
    }
}

/// Dino ids are short lowercase slugs like `trex`. The server doesn't keep
/// its own list of species (the art lives in the front end), it just refuses
/// anything that couldn't be one.
fn is_valid_dino_id(id: &str) -> bool {
    (1..=32).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_lowercase() || b == b'-')
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dino_ids() {
        assert!(is_valid_dino_id("trex"));
        assert!(is_valid_dino_id("para-saur"));
        assert!(!is_valid_dino_id(""));
        assert!(!is_valid_dino_id("TRex"));
        assert!(!is_valid_dino_id("../etc"));
        assert!(!is_valid_dino_id(&"a".repeat(33)));
    }

    #[test]
    fn fills_and_orders_profiles() {
        let mut data = SaveData {
            profiles: vec![
                Profile::new("orange", Level::Easy),
                Profile::new("purple", Level::Easy),
            ],
        };
        data.fill_missing_profiles();
        let ids: Vec<_> = data.profiles.iter().map(|p| p.id.as_str()).collect();
        assert_eq!(ids, PROFILE_IDS);
        // Existing profile kept as-is, not reset to the default level.
        assert_eq!(data.profiles[1].level, Level::Easy);
    }
}
