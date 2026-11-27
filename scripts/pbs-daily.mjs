#!/usr/bin/env node
/**
 * Builds pbs-daily.json from human-approved clips in pbs/curated.json, and (when a channel ID is
 * configured) lists new PBS NewsHour uploads from the channel's public RSS feed in
 * pbs/candidates.json for a person to review.
 *
 * Nothing here downloads captions or video: picking a clean 30–45 s segment and writing its
 * transcript cues is a human step, which keeps us inside YouTube's terms.
 * No dependencies; Node 20+.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const config = read('pbs/config.json');
const curated = read('pbs/curated.json');
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
const LEVELS = new Set(['beginner', 'intermediate', 'advanced']);

export function validateClip(c, { minSeconds = 30, maxSeconds = 45 } = {}) {
  const problems = [];
  if (!c || typeof c !== 'object') return ['not an object'];
  if (typeof c.id !== 'string' || !c.id) problems.push('missing id');
  if (typeof c.videoId !== 'string' || !YT_ID.test(c.videoId)) problems.push('videoId must be an 11-character YouTube id');
  const len = c.endSeconds - c.startSeconds;
  if (!(typeof c.startSeconds === 'number' && typeof c.endSeconds === 'number' && len > 0)) problems.push('bad start/end');
  else if (len < minSeconds || len > maxSeconds) problems.push(`segment is ${len}s (want ${minSeconds}–${maxSeconds}s)`);
  if (c.level && !LEVELS.has(c.level)) problems.push(`unknown level ${c.level}`);
  for (const [i, cue] of (c.transcript ?? []).entries()) {
    if (typeof cue.text !== 'string' || !cue.text.trim()) problems.push(`cue ${i}: empty text`);
    if (!(cue.startSeconds >= c.startSeconds && cue.endSeconds <= c.endSeconds + 0.5 && cue.endSeconds >= cue.startSeconds)) {
      problems.push(`cue ${i}: outside the segment`);
    }
  }
  return problems;
}

export function buildFeed(clips, cfg, now = new Date()) {
  const valid = [];
  for (const c of clips) {
    const problems = validateClip(c, cfg);
    if (problems.length) console.warn(`skip ${c?.id ?? '?'}: ${problems.join('; ')}`);
    else valid.push(c);
  }
  valid.sort((a, b) => String(b.publishedAt ?? '').localeCompare(String(a.publishedAt ?? '')));
  return { updatedAt: now.toISOString(), clips: valid.slice(0, cfg.maxClips ?? 30) };
}

export function parseRss(xml) {
  const out = [];
  for (const entry of xml.split('<entry>').slice(1)) {
    const id = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(entry)?.[1];
    const title = /<title>([^<]*)<\/title>/.exec(entry)?.[1] ?? '';
    const publishedAt = /<published>([^<]+)<\/published>/.exec(entry)?.[1] ?? '';
    if (id && YT_ID.test(id)) out.push({ videoId: id, title: title.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), publishedAt });
  }
  return out;
}

async function main() {
  const feed = buildFeed(curated, config);
  // Only rewrite the file when the clips change, so the daily run doesn't create empty commits.
  let previous = null;
  try {
    previous = read('pbs-daily.json');
  } catch {}
  if (!previous || JSON.stringify(previous.clips) !== JSON.stringify(feed.clips)) {
    writeFileSync('pbs-daily.json', JSON.stringify(feed, null, 2) + '\n');
    console.log(`pbs-daily.json: ${feed.clips.length} clip(s)`);
  } else {
    console.log('pbs-daily.json unchanged');
  }

  if (!config.channelId) {
    console.log('No channelId in pbs/config.json; skipping new-video check.');
    return;
  }
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(config.channelId)}`);
  if (!res.ok) throw new Error(`RSS HTTP ${res.status}`);
  const known = new Set([...curated.map((c) => c.videoId), ...read('pbs/candidates.json').map((c) => c.videoId)]);
  const fresh = parseRss(await res.text()).filter((v) => !known.has(v.videoId));
  if (fresh.length) {
    const candidates = [...fresh, ...read('pbs/candidates.json')].slice(0, 50);
    writeFileSync('pbs/candidates.json', JSON.stringify(candidates, null, 2) + '\n');
    console.log(`${fresh.length} new candidate video(s) to review in pbs/candidates.json`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
