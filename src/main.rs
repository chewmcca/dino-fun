use std::net::IpAddr;
use std::path::PathBuf;
use std::process::ExitCode;

use clap::Parser;

/// Dino Fun: a dinosaur game for little kids. Starts a local web server;
/// open the printed address in a browser.
#[derive(Parser)]
#[command(version)]
struct Args {
    /// Address to listen on. Use 0.0.0.0 to play from a tablet on your home network.
    #[arg(long, default_value = "127.0.0.1")]
    host: IpAddr,

    #[arg(long, short, default_value_t = 3000)]
    port: u16,

    /// Where sticker collections are saved.
    #[arg(long, default_value = "dino-fun-save.json")]
    save_file: PathBuf,
}

#[tokio::main]
async fn main() -> ExitCode {
    let args = Args::parse();

    let store = match dino_fun::store::Store::load(&args.save_file) {
        Ok(s) => s,
        Err(e) => {
            eprintln!("error: {e}");
            return ExitCode::FAILURE;
        }
    };
    let save_path = store.path().display().to_string();

    let listener = match tokio::net::TcpListener::bind((args.host, args.port)).await {
        Ok(l) => l,
        Err(e) => {
            eprintln!("error: can't listen on {}:{}: {e}", args.host, args.port);
            return ExitCode::FAILURE;
        }
    };

    let shown_host = if args.host.is_loopback() || args.host.is_unspecified() {
        "localhost".to_owned()
    } else {
        args.host.to_string()
    };
    println!(
        "🦖 Dino Fun is ready! Open http://{shown_host}:{}",
        args.port
    );
    println!("   Stickers are saved in {save_path}. Press Ctrl+C to stop.");

    let server = axum::serve(listener, dino_fun::app(store)).with_graceful_shutdown(async {
        let _ = tokio::signal::ctrl_c().await;
        println!("\nBye! 🦕");
    });
    if let Err(e) = server.await {
        eprintln!("error: {e}");
        return ExitCode::FAILURE;
    }
    ExitCode::SUCCESS
}
