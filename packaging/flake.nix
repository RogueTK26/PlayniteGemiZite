{
  description = "PlayniteGemiZite — Multi-Platform & Cross-Play Game Library Manager (Bazzite, Linux, ChromeOS, macOS arm64/x86_64)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" "x86_64-darwin" ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in {
      packages = forAllSystems (system:
        let
          pkgs = import nixpkgs { inherit system; };
        in {
          default = pkgs.stdenv.mkDerivation {
            pname = "playnite-gemizite";
            version = "10.90.1";
            src = ./..;

            buildInputs = [ pkgs.python3 pkgs.xdg-utils ];

            installPhase = ''
              mkdir -p $out/bin $out/share/playnite-gemizite $out/share/applications
              cp -r dist/* $out/share/playnite-gemizite/ || true
              install -Dm755 packaging/playnite-host-server.py $out/share/playnite-gemizite/playnite-host-server.py
              install -Dm755 flatpak/playnite-bazzite-launcher.sh $out/bin/playnite-gemizite
              install -Dm644 flatpak/link.playnite.PlayniteBazzite.desktop $out/share/applications/link.playnite.PlayniteBazzite.desktop
            '';
          };
        });
    };
}
