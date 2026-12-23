#!/usr/bin/env bash
# Construit le programme d'installation Windows « MEDIGEST Relais » dans dist/relais/.
# Lancé par GitHub Actions après « npm run build » (il faut NSIS : sudo apt-get install -y nsis).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p dist/relais
makensis -V2 -DSORTIE="$PWD/dist/relais/MEDIGEST-Relais-Installation.exe" relais-windows/MEDIGEST-Relais.nsi
ls -l dist/relais
