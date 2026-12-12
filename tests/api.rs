use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};

use axum::body::Body;
use axum::http::{Request, StatusCode, header};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

use dino_fun::store::{Store, StoreError};

/// A fresh save-file path per test, cleaned up on drop.
struct TempSave(PathBuf);

impl TempSave {
    fn new() -> Self {
        static N: AtomicU32 = AtomicU32::new(0);
        let n = N.fetch_add(1, Ordering::Relaxed);
        let dir = std::env::temp_dir().join(format!("dino-fun-test-{}-{n}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        Self(dir.join("save.json"))
    }
}

impl Drop for TempSave {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(self.0.parent().unwrap());
    }
}

async fn send(
    app: &axum::Router,
    method: &str,
    uri: &str,
    body: Option<Value>,
) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    let body = match body {
        Some(v) => {
            req = req.header(header::CONTENT_TYPE, "application/json");
            Body::from(v.to_string())
        }
        None => Body::empty(),
    };
    let res = app.clone().oneshot(req.body(body).unwrap()).await.unwrap();
    let status = res.status();
    let bytes = res.into_body().collect().await.unwrap().to_bytes();
    let json = serde_json::from_slice(&bytes).unwrap_or(Value::Null);
    (status, json)
}

fn app_with(save: &TempSave) -> axum::Router {
    dino_fun::app(Store::load(&save.0).unwrap())
}

#[tokio::test]
async fn fresh_save_has_both_profiles() {
    let save = TempSave::new();
    let (status, body) = send(&app_with(&save), "GET", "/api/profiles", None).await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        body,
        json!([
            {"id": "green", "level": "easy", "stickers": {}},
            {"id": "orange", "level": "hard", "stickers": {}},
        ])
    );
    // Nothing is written until something changes.
    assert!(!save.0.exists());
}

#[tokio::test]
async fn stickers_count_up_and_survive_a_restart() {
    let save = TempSave::new();
    let app = app_with(&save);
    for _ in 0..2 {
        let (status, _) = send(
            &app,
            "POST",
            "/api/profiles/green/stickers",
            Some(json!({"dino": "trex"})),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
    }
    let (_, body) = send(
        &app,
        "POST",
        "/api/profiles/green/stickers",
        Some(json!({"dino": "stego"})),
    )
    .await;
    assert_eq!(body["stickers"], json!({"stego": 1, "trex": 2}));

    // A new server on the same file sees them.
    let (_, body) = send(&app_with(&save), "GET", "/api/profiles", None).await;
    assert_eq!(body[0]["stickers"], json!({"stego": 1, "trex": 2}));
    assert_eq!(body[1]["stickers"], json!({}));
}

#[tokio::test]
async fn level_can_be_changed() {
    let save = TempSave::new();
    let app = app_with(&save);
    let (status, body) = send(
        &app,
        "PUT",
        "/api/profiles/green/level",
        Some(json!({"level": "hard"})),
    )
    .await;
    assert_eq!(status, StatusCode::OK);
    assert_eq!(body["level"], "hard");

    let (status, _) = send(
        &app,
        "PUT",
        "/api/profiles/green/level",
        Some(json!({"level": "expert"})),
    )
    .await;
    assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
}

#[tokio::test]
async fn bad_requests_are_rejected() {
    let save = TempSave::new();
    let app = app_with(&save);
    let (status, _) = send(
        &app,
        "POST",
        "/api/profiles/purple/stickers",
        Some(json!({"dino": "trex"})),
    )
    .await;
    assert_eq!(status, StatusCode::NOT_FOUND);
    let (status, body) = send(
        &app,
        "POST",
        "/api/profiles/green/stickers",
        Some(json!({"dino": "../../x"})),
    )
    .await;
    assert_eq!(status, StatusCode::BAD_REQUEST);
    assert!(body["error"].as_str().unwrap().contains("invalid dino"));
    assert!(!save.0.exists(), "rejected requests must not write");
}

#[test]
fn corrupt_save_is_an_error_not_a_reset() {
    let save = TempSave::new();
    std::fs::write(&save.0, "{ not json").unwrap();
    assert!(matches!(
        Store::load(&save.0),
        Err(StoreError::Corrupt { .. })
    ));
    // The file is left alone for a grown-up to look at.
    assert_eq!(std::fs::read_to_string(&save.0).unwrap(), "{ not json");
}

#[tokio::test]
async fn serves_the_game() {
    let save = TempSave::new();
    let app = app_with(&save);
    let res = app
        .clone()
        .oneshot(Request::get("/").body(Body::empty()).unwrap())
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::OK);
    assert!(
        res.headers()[header::CONTENT_TYPE]
            .to_str()
            .unwrap()
            .starts_with("text/html")
    );

    let res = app
        .clone()
        .oneshot(
            Request::get("/static/js/app.js")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert!(
        res.headers()[header::CONTENT_TYPE]
            .to_str()
            .unwrap()
            .starts_with("text/javascript")
    );

    let res = app
        .oneshot(
            Request::get("/static/../Cargo.toml")
                .body(Body::empty())
                .unwrap(),
        )
        .await
        .unwrap();
    assert_eq!(res.status(), StatusCode::NOT_FOUND);
}

/// Every file under web/ must be in the embedded asset table, or the browser
/// would get a 404 for it.
#[test]
fn every_web_file_is_embedded() {
    fn walk(dir: &std::path::Path, root: &std::path::Path, out: &mut Vec<String>) {
        for entry in std::fs::read_dir(dir).unwrap() {
            let path = entry.unwrap().path();
            if path.is_dir() {
                walk(&path, root, out);
            } else {
                out.push(
                    path.strip_prefix(root)
                        .unwrap()
                        .to_string_lossy()
                        .replace('\\', "/"),
                );
            }
        }
    }
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("web");
    let mut files = vec![];
    walk(&root, &root, &mut files);
    for f in &files {
        assert!(
            dino_fun::assets::get(f).is_some(),
            "web/{f} is not listed in src/assets.rs"
        );
    }
    assert_eq!(files.len(), dino_fun::assets::ASSETS.len());
}
