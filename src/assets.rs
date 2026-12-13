//! The front end, compiled into the binary with `include_str!`.
//!
//! That keeps the game a single file you can run from anywhere (and makes the
//! Nix package trivial). There are only a handful of files, so a plain table
//! does the job without pulling in `rust-embed`; a test checks every file
//! under `web/` is listed here so nothing gets forgotten.

pub struct Asset {
    pub path: &'static str,
    pub content_type: &'static str,
    pub body: &'static str,
}

macro_rules! assets {
    ($($path:literal => $ty:expr),* $(,)?) => {
        &[$(Asset {
            path: $path,
            content_type: $ty,
            body: include_str!(concat!("../web/", $path)),
        }),*]
    };
}

const JS: &str = "text/javascript; charset=utf-8";

pub const ASSETS: &[Asset] = assets! {
    "index.html" => "text/html; charset=utf-8",
    "style.css" => "text/css; charset=utf-8",
    "js/app.js" => JS,
    "js/art.js" => JS,
    "js/sound.js" => JS,
    "js/music.js" => JS,
    "js/ui.js" => JS,
    "js/games/eggs.js" => JS,
    "js/games/feed.js" => JS,
    "js/games/find.js" => JS,
    "js/games/match.js" => JS,
    "js/games/colour.js" => JS,
    "js/facts.js" => JS,
    "js/traits.js" => JS,
    "js/games/mystery.js" => JS,
};

pub fn get(path: &str) -> Option<&'static Asset> {
    ASSETS.iter().find(|a| a.path == path)
}
