# CLAUDE.md — English-content (static backend)

Public content store for the GenAm Listen & Speak app (`tamdoan37/EnglishSpeakingApp`). No server,
no database: just static files served by Cloudflare Pages (target) or jsDelivr (current:
`https://cdn.jsdelivr.net/gh/tamdoan37/English-content@main/`). Cost must stay $0/month.

## What lives here
```text
manifest.json                   master catalog the app fetches on launch (keep < 20 KB)
pbs-daily.json                  daily PBS NewsHour clip feed (YouTube IDs, start/end seconds, transcript cues)
beginner/ intermediate/ advanced/<lessonId>/
  lesson.json  timestamps.json  audio.mp3  scene.webp
art/<lessonId>.webp             hand-made scene images (< 80 KB each)
.github/workflows/              scheduled automation (PBS feed)
```
Current pipeline output still uses `lessons/<lessonId>/`; moving to level folders is planned
(see the app repo's CLAUDE.md §10). Don't move folders by hand: old app versions read `path`.

## Rules
1. **Generated files are never hand-edited.** `manifest.json`, `lesson.json`, `timestamps.json`
   and `audio.mp3` come from `pipeline/` in the app repo. To fix a typo, edit
   `EnglishSpeakingApp/content/lessons/<id>.json` and rebuild; the version hash changes and apps
   refresh their copy automatically.
2. **Backward compatibility:** only add optional fields; never rename or remove existing ones.
   Content that needs a newer app carries `minAppVersion`. Removing a lesson from
   `manifest.json` retires it.
3. **Original content only.** The lesson structure is modeled on ESL-lab, but no dialogue,
   question, audio or wording is copied from any site.
4. **PBS clips:** real video IDs from the official PBS NewsHour YouTube channel only, 30–45 s
   segments, never invented. No caption scraping that breaks YouTube's terms; a person approves
   segment times and transcript cues.
5. **Limits:** Cloudflare Pages free plan allows 25 MiB per file and 20,000 files per deploy;
   GitHub soft limit ~1 GB per repo, so add `English-content-vol2` and reference full URLs then.
6. **After pushing** (while on jsDelivr), purge
   `https://purge.jsdelivr.net/gh/tamdoan37/English-content@main/manifest.json`.
7. **Git:** push to `main`, commits authored by `tamdoan37`, no AI attribution anywhere, no
   `claude/…` branches. Never commit the Azure key.
