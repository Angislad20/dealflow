{
  description = "DEALFLOW — Investment Screening & Opportunity Intelligence Platform";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs =
    { self, nixpkgs }:
    let
      systems = [
        "x86_64-linux"
        "aarch64-linux"
        "x86_64-darwin"
        "aarch64-darwin"
      ];
      forAllSystems = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
    in
    {
      devShells = forAllSystems (pkgs: {
        default = pkgs.mkShell {
          name = "dealflow-dev";

          packages = with pkgs; [
            # Backend
            python312
            uv
            ruff

            # Frontend
            nodejs_22
            pnpm

            # Tooling & DB client
            just
            postgresql_16
          ];

          shellHook = ''
            export UV_PYTHON="${pkgs.python312}/bin/python3"
            export UV_PYTHON_DOWNLOADS="never"
            export LD_LIBRARY_PATH="${pkgs.lib.makeLibraryPath [ pkgs.stdenv.cc.cc.lib pkgs.zlib ]}:''${LD_LIBRARY_PATH:-}"
          '';
        };
      });
    };
}
