//! HTTP layer: serves the embedded game and a tiny JSON API for profiles and
//! stickers.
//!
//! | Method | Path                           | Body                  |
//! |--------|--------------------------------|-----------------------|
//! | GET    | `/api/profiles`                |                       |
//! | PUT    | `/api/profiles/{id}/level`     | `{"level":"easy"}`    |
//! | POST   | `/api/profiles/{id}/stickers`  | `{"dino":"trex"}`     |

pub mod assets;
pub mod store;

use std::sync::{Arc, Mutex};

use axum::extract::{Path, State};
use axum::http::{StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use serde::Deserialize;

use store::{Level, Profile, Store, StoreError};

/// A std `Mutex` rather than tokio's: the critical section is a tiny
/// synchronous file write and never holds the lock across an `.await`.
type AppState = Arc<Mutex<Store>>;

pub fn app(store: Store) -> Router {
    Router::new()
        .route("/", get(index))
        .route("/static/{*path}", get(static_file))
        .route("/api/profiles", get(list_profiles))
        .route("/api/profiles/{id}/level", put(set_level))
        .route("/api/profiles/{id}/stickers", post(add_sticker))
        .with_state(Arc::new(Mutex::new(store)))
}

async fn index() -> Response {
    static_file(Path("index.html".to_owned())).await
}

async fn static_file(Path(path): Path<String>) -> Response {
    match assets::get(&path) {
        Some(a) => (
            [
                (header::CONTENT_TYPE, a.content_type),
                (header::CACHE_CONTROL, "no-cache"),
            ],
            a.body,
        )
            .into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn list_profiles(State(store): State<AppState>) -> Json<Vec<Profile>> {
    Json(lock(&store).profiles().to_vec())
}

#[derive(Deserialize)]
struct LevelBody {
    level: Level,
}

async fn set_level(
    State(store): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<LevelBody>,
) -> Result<Json<Profile>, ApiError> {
    Ok(Json(lock(&store).set_level(&id, body.level)?))
}

#[derive(Deserialize)]
struct StickerBody {
    dino: String,
}

async fn add_sticker(
    State(store): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<StickerBody>,
) -> Result<Json<Profile>, ApiError> {
    Ok(Json(lock(&store).add_sticker(&id, &body.dino)?))
}

/// A panic while holding the lock can't leave the store half-updated
/// (`Store::update` only swaps in fully written data), so poisoning is safe
/// to ignore.
fn lock(store: &AppState) -> std::sync::MutexGuard<'_, Store> {
    store.lock().unwrap_or_else(|e| e.into_inner())
}

struct ApiError(StoreError);

impl From<StoreError> for ApiError {
    fn from(e: StoreError) -> Self {
        Self(e)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let status = match self.0 {
            StoreError::UnknownProfile(_) => StatusCode::NOT_FOUND,
            StoreError::InvalidDino(_) => StatusCode::BAD_REQUEST,
            StoreError::Io { .. } | StoreError::Corrupt { .. } => {
                eprintln!("error: {}", self.0);
                StatusCode::INTERNAL_SERVER_ERROR
            }
        };
        (
            status,
            Json(serde_json::json!({ "error": self.0.to_string() })),
        )
            .into_response()
    }
}
