{
  description = "Dino Fun: a dinosaur browser game for little kids, served by a small Rust server";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        dino-fun = pkgs.rustPlatform.buildRustPackage {
          pname = "dino-fun";
          version = "0.1.0";
          src = ./.;
          cargoLock.lockFile = ./Cargo.lock;
          meta.mainProgram = "dino-fun";
        };
      in
      {
        # `nix build` / `nix run`: the web files are compiled into the binary,
        # so the result is a single self-contained executable.
        packages.default = dino-fun;
        apps.default = flake-utils.lib.mkApp { drv = dino-fun; };

        # `nix develop`: toolchain for hacking on it.
        devShells.default = pkgs.mkShell {
          packages = [
            pkgs.cargo
            pkgs.rustc
            pkgs.clippy
            pkgs.rustfmt
            pkgs.rust-analyzer
          ];
        };
      });
}
