# AGENTS.md — English-content (static backend)

Instructions for any coding agent or contributor. Also read the app repo's `AGENTS.md`
(`tamdoan37/EnglishSpeakingApp`), especially §0 (ground rules) and §12 (branches and previews).
Verify facts in the files before stating them; never invent video or channel IDs.

Public content store for the GenAm Listen & Speak app (`tamdoan37/EnglishSpeakingApp`). No server,
no database: just static files served by Cloudflare Pages (`https://english-content.pages.dev/`,
tried first by the app) and jsDelivr (`https://cdn.jsdelivr.net/gh/tamdoan37/English-content@main/`,
fallback). Cost must stay $0/month. See README.md for Cloudflare setup and the PBS workflow.

## What lives here
```text
manifest.json                   master catalog the app fetches on launch (keep < 20 KB)
pbs-daily.json                  daily PBS NewsHour clip feed, generated from pbs/curated.json
pbs/                            config.json, curated.json (approved clips), candidates.json (to review)
scripts/pbs-daily.mjs           feed builder + RSS candidate finder (tested by pbs-daily.test.mjs)
_headers                        Cloudflare Pages cache rules
beginner/ intermediate/ advanced/<lessonId>/
  lesson.json  timestamps.json  audio.mp3  scene.webp
art/<lessonId>.webp             hand-made scene images (< 80 KB each)
.github/workflows/              scheduled automation (PBS feed)
```
The pipeline writes `<level>/<lessonId>/` and moves packs from the old `lessons/<lessonId>/`
layout itself. Don't move folders by hand: apps read each lesson's `path` from the manifest.

## Rules
1. **Generated files are never hand-edited.** `manifest.json`, `lesson.json`, `timestamps.json`
   and `audio.mp3` come from `pipeline/` in the app repo. To fix a typo, edit
   `EnglishSpeakingApp/content/lessons/<id>.json` and rebuild; the version hash changes and apps
   refresh their copy automatically.
2. **Backward compatibility:** only add optional fields; never rename or remove existing ones.
   Content that needs a newer app carries `minAppVersion`. Deleting a lesson script in the app
   repo makes the pipeline list it under `retired`, which hides it and removes downloaded copies.
3. **Original content only.** The lesson structure is modeled on ESL-lab, but no dialogue,
   question, audio or wording is copied from any site.
4. **PBS clips:** real video IDs from the official PBS NewsHour YouTube channel only, 30–45 s
   segments, never invented. No caption scraping that breaks YouTube's terms; a person approves
   segment times and transcript cues in `pbs/curated.json`. Run
   `node --test scripts/pbs-daily.test.mjs` after changing the script.
5. **Limits:** Cloudflare Pages free plan allows 25 MiB per file and 20,000 files per deploy;
   GitHub soft limit ~1 GB per repo, so add `English-content-vol2` and reference full URLs then.
6. **After pushing** (while on jsDelivr), purge
   `https://purge.jsdelivr.net/gh/tamdoan37/English-content@main/manifest.json`.
7. **Git:** every change goes on its own branch (`content/<name>`, `fix/<name>`, `docs/<name>`)
   with a PR to `main`; the `checks` workflow must pass and the developer reviews the Cloudflare Pages
   branch preview (once the Pages project exists) before merging. Agents don't merge their own PRs.
   Commits are authored by `tamdoan37` with plain messages: no AI or tool names anywhere (files,
   branches, commits, PRs). Never commit the Azure key.
8. **Exception:** the scheduled `pbs-daily` Action commits `pbs-daily.json` and
   `pbs/candidates.json` to `main` itself. It only republishes clips already approved through a PR
   to `pbs/curated.json`.
9. **Current state (keep updated):** 104 generated lessons (24 beginner, 40 intermediate, 40 advanced)
   as two-file packs (`lesson.json` with word timings + `audio.mp3`) and `manifest.json`; `pbs/config.json`
   `channelId` is empty; `pbs/curated.json` is empty; Cloudflare Pages project not created.
