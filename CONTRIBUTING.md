# How work moves through this repo

1. **Issue.** Every change starts as a GitHub issue with a user story and acceptance criteria.
2. **Branch.** Branch off `main`: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `ci/<topic>` or `docs/<topic>`.
3. **Commits.** Small commits in [Conventional Commits](https://www.conventionalcommits.org) style, for example `feat(attendance): clock out with a photo`.
4. **Pull request.** Open a PR that says `Closes #<issue>` and fill in the checklist. `main` is protected: it only changes through PRs, and the required CI checks must pass first.
5. **CI** (`.github/workflows/ci.yml`) runs on every PR and on `main`:
   - backend build and unit tests (on Linux, and also on macOS and Windows),
   - web type check and build,
   - web unit tests, and a check that the input limits file is identical in the API and the web app,
   - end-to-end smoke test against the full Docker Compose stack, on MySQL and on PostgreSQL,
   - browser tests (Playwright) on a desktop and a phone profile,
   - the release image (the one production runs) started on PostgreSQL and smoke-tested.
6. **Merge.** Merge commits keep each PR's commits visible in the history.
7. **Deploy** (`.github/workflows/deploy.yml`). When CI passes on `main`, the Deploy workflow asks the Render API to deploy that exact commit, waits until the deploy is live and `/api/health` reports the new commit, then runs a read-only production check (`backend/scripts/prod-check.mjs`). Vercel deploys the web app from `main` on its own and builds a preview for every pull request.
8. **Release.** Versions are tagged (`v1.0.0`) with notes in `CHANGELOG.md`.

## Run the checks locally

```bash
cd backend && npm ci && npm run build && npm test
cd ../web && npm ci && npm run build
cd .. && docker compose up --build -d
node backend/scripts/wait-for-api.mjs http://localhost:8080/api
node backend/scripts/smoke-test.mjs http://localhost:8080/api
```

All scripts are Node (`.mjs`), so the same commands work in macOS Terminal, Windows PowerShell or Command Prompt, and Linux shells.
