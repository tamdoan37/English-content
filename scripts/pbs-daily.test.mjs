import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildFeed, parseRss, validateClip } from './pbs-daily.mjs';

const ok = { id: 'c1', videoId: 'abcdefghijk', startSeconds: 100, endSeconds: 140, level: 'intermediate', publishedAt: '2026-11-01',
  transcript: [{ startSeconds: 100, endSeconds: 104, text: 'Good evening.' }] };

test('validates segment length, ids and cues', () => {
  assert.deepEqual(validateClip(ok), []);
  assert.match(validateClip({ ...ok, endSeconds: 200 }).join(), /segment is 100s/);
  assert.match(validateClip({ ...ok, videoId: 'x' }).join(), /11-character/);
  assert.match(validateClip({ ...ok, transcript: [{ startSeconds: 10, endSeconds: 12, text: 'early' }] }).join(), /outside/);
});

test('feed keeps valid clips, newest first, capped', () => {
  const feed = buildFeed([ok, { ...ok, id: 'c2', publishedAt: '2026-11-20' }, { ...ok, id: 'bad', videoId: '?' }], { maxClips: 30 });
  assert.deepEqual(feed.clips.map((c) => c.id), ['c2', 'c1']);
  assert.equal(buildFeed([ok, { ...ok, id: 'c2' }], { maxClips: 1 }).clips.length, 1);
});

test('parses YouTube RSS entries', () => {
  const xml = '<feed><entry><yt:videoId>abcdefghijk</yt:videoId><title>News &amp; more</title><published>2026-11-27T00:00:00Z</published></entry></feed>';
  assert.deepEqual(parseRss(xml), [{ videoId: 'abcdefghijk', title: 'News & more', publishedAt: '2026-11-27T00:00:00Z' }]);
});
