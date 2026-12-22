#!/usr/bin/env bash
# On your computer: copy the server's backups here. Usage: deploy/pull-backups.sh ubuntu@SERVER [folder]
set -euo pipefail
target=${1:?usage: deploy/pull-backups.sh user@server [folder]}
folder=${2:-$HOME/aura-backups}
mkdir -p "$folder"
chmod 700 "$folder"
scp -p "$target:/opt/aura/backups/*.gz" "$folder/"
echo "copied to $folder"
