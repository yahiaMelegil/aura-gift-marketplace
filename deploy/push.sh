#!/usr/bin/env bash
# From your computer (or the deploy workflow): send the committed code to the server and release it.
# Usage: deploy/push.sh ubuntu@SERVER
# Only committed files are sent (git archive), never your local .env or vendor folder.
set -euo pipefail
target=${1:?usage: deploy/push.sh user@server}
cd "$(git rev-parse --show-toplevel)"
release=$(git rev-parse --short=12 HEAD)
dir=/opt/aura/releases/$release

echo "== sending $release to $target"
git archive --format=tar HEAD backend docker/prod deploy | ssh "$target" "mkdir -p $dir && tar -xf - -C $dir"
ssh "$target" "bash $dir/deploy/release.sh $release && ln -sfn $dir /opt/aura/current"
