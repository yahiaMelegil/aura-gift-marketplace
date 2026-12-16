# Contributing

## Branches

- `develop` is the default branch: all work lands here. It is always in a working state.
- `main` holds releases only. Every release is tagged `vX.Y.Z`.
- Work happens on short branches from `develop`: `feat/`, `fix/`, `chore/`, `docs/`, `ci/`.
- Example: `feat/catalog-filters`.
- A hotfix is a branch from `main`. It is merged into `main` and then into `develop`.
- Nobody pushes directly to `main` or `develop`; the `pre-push` hook refuses it.
- Branches are not deleted after they are merged, so they stay visible in the history.

## Commits

We use [Conventional Commits](https://www.conventionalcommits.org/):

type(scope): short description


Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`, `style`.

## Pull requests

1. Open an issue first, or reference an existing one.
2. Push your branch and open a pull request into `develop`.
3. Write `Closes #N` in the description (it works because `develop` is the default branch).
4. Wait for the checks to pass.
5. Merge with a merge commit (`gh pr merge --merge`). Do not squash, and do not delete the branch.

## Daily routine

git switch develop
git pull
git switch -c feat/something

After your pull request is merged:

git switch develop
git pull

Keep the local branch.

## Releases

1. Open a pull request from `develop` to `main` and merge it with a merge commit.
2. Tag the merge commit on `main`: `git tag -a v1.0.0 -m "v1.0.0"` and `git push origin v1.0.0`.
3. Merge `main` back into `develop` if the release changed anything on `main` (for example a hotfix).
