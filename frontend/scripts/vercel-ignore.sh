#!/bin/sh
# Vercel "Ignored Build Step" (vercel.json: ignoreCommand). It runs in the project's Root Directory (frontend).
# Exit 0 skips the build, exit 1 builds. When in doubt it builds.
previous=${VERCEL_GIT_PREVIOUS_SHA:-}
current=${VERCEL_GIT_COMMIT_SHA:-}

# First deployment of a branch.
[ -n "$previous" ] || exit 1
# Same commit again: a manual redeploy, or a deploy hook asking for a rebuild because the content changed.
[ "$previous" != "$current" ] || exit 1
# The previous commit is not in Vercel's shallow clone.
git cat-file -e "$previous^{commit}" 2>/dev/null || exit 1

# Nothing under frontend/ changed since the last successful deployment.
git diff --quiet "$previous" HEAD -- . && exit 0
exit 1
