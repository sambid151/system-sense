import { describe, expect, it } from 'vitest';
import { emptyProgress, isEmptyProgress, MAX_ENTRIES, migrateProgress, parseProgress, PROGRESS_SCHEMA_VERSION } from './progressData';
import { V1_EMPTY, V1_FULL, V1_PARTIAL, V1_WITH_JUNK, V1_WITH_JUNK_CLEANED, V2_FULL } from './progressFixtures';

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

describe('migrating existing v1 data', () => {
  it('keeps every completed concept, solved lab, quiz result, bookmark and timestamp exactly', () => {
    const out = migrateProgress(clone(V1_PARTIAL));
    expect(out.read).toEqual(V1_PARTIAL.read);
    expect(out.solved).toEqual(V1_PARTIAL.solved);
    expect(out.quiz).toEqual(V1_PARTIAL.quiz);
    expect(out.bookmarks).toEqual(V1_PARTIAL.bookmarks);
  });

  it('adds the new field with a neutral value and nothing else', () => {
    const out = migrateProgress(clone(V1_PARTIAL));
    expect(out.lastVisit).toBeNull();
    expect(Object.keys(out).sort()).toEqual(['bookmarks', 'lastVisit', 'quiz', 'read', 'solved']);
  });

  it('does not add fabricated timestamps to old quiz records', () => {
    for (const q of Object.values(migrateProgress(clone(V1_PARTIAL)).quiz)) expect('at' in q).toBe(false);
  });

  it('keeps a heavily populated record intact', () => {
    const out = migrateProgress(clone(V1_FULL));
    expect(out.read).toEqual(V1_FULL.read);
    expect(out.quiz).toEqual(V1_FULL.quiz);
    expect(Object.keys(out.read)).toHaveLength(12);
  });

  it('turns an empty v1 record into an empty v2 record', () => {
    expect(migrateProgress(clone(V1_EMPTY))).toEqual(emptyProgress());
  });

  it('is repeatable: migrating again changes nothing', () => {
    const once = migrateProgress(clone(V1_PARTIAL));
    expect(migrateProgress(clone(once))).toEqual(once);
    expect(migrateProgress(migrateProgress(clone(V1_WITH_JUNK)))).toEqual(migrateProgress(clone(V1_WITH_JUNK)));
  });

  it('does not modify its input', () => {
    const input = clone(V1_PARTIAL);
    migrateProgress(input);
    expect(input).toEqual(V1_PARTIAL);
  });

  it('reads a current v2 record unchanged', () => {
    expect(migrateProgress(clone(V2_FULL))).toEqual(V2_FULL);
    expect(PROGRESS_SCHEMA_VERSION).toBe(2);
  });
});

describe('damaged or unexpected data (lenient)', () => {
  it('keeps the valid entries and drops only the invalid ones', () => {
    expect(migrateProgress(clone(V1_WITH_JUNK))).toEqual(V1_WITH_JUNK_CLEANED);
  });

  it('refuses prototype-polluting and reserved keys', () => {
    const raw = JSON.parse('{"read":{"__proto__":1766300000000,"constructor":1766300000000,"ok":1766300000000},"solved":{},"quiz":{},"bookmarks":{}}');
    const out = migrateProgress(raw);
    expect(Object.keys(out.read)).toEqual(['ok']);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it.each([undefined, null, 'garbage', 42, true, [], [1, 2], () => 1])('returns an empty record for %s without throwing', (input) => {
    expect(isEmptyProgress(migrateProgress(input))).toBe(true);
  });

  it('counts what it left out', () => {
    expect(parseProgress(clone(V1_WITH_JUNK), 'lenient').dropped).toBeGreaterThan(5);
    expect(parseProgress(clone(V1_PARTIAL), 'lenient').dropped).toBe(0);
  });

  it('treats a missing map as empty rather than failing', () => {
    const out = migrateProgress({ read: { a1: 1_766_300_000_000 } });
    expect(out.read).toEqual({ a1: 1_766_300_000_000 });
    expect(out.solved).toEqual({});
  });

  it('keeps a quiz result but drops a bad timestamp on it', () => {
    const out = migrateProgress({ read: {}, solved: {}, bookmarks: {}, quiz: { a1: { correct: 2, total: 3, at: 'soon' } } });
    expect(out.quiz.a1).toEqual({ correct: 2, total: 3 });
  });

  it('rejects an unusable lastVisit but keeps everything else', () => {
    const out = migrateProgress({ ...clone(V1_PARTIAL), lastVisit: { slug: 'caching', section: 'Not A Section!', at: 5 } });
    expect(out.lastVisit).toBeNull();
    expect(out.read).toEqual(V1_PARTIAL.read);
  });

  it('caps the number of entries', () => {
    const read: Record<string, number> = {};
    for (let i = 0; i < MAX_ENTRIES + 50; i++) read[`k${i}`] = 1_766_300_000_000 + i;
    expect(Object.keys(migrateProgress({ read, solved: {}, quiz: {}, bookmarks: {} }).read)).toHaveLength(MAX_ENTRIES);
  });
});

describe('strict parsing (imported files)', () => {
  it('accepts a clean v2 record and returns it unchanged', () => {
    const r = parseProgress(clone(V2_FULL), 'strict');
    expect(r.errors).toEqual([]);
    expect(r.data).toEqual(V2_FULL);
  });

  it('accepts a v1-shaped record that has no lastVisit', () => {
    const r = parseProgress(clone(V1_PARTIAL), 'strict');
    expect(r.errors).toEqual([]);
    expect(r.data.lastVisit).toBeNull();
  });

  it('reports every problem instead of dropping entries quietly', () => {
    const r = parseProgress(clone(V1_WITH_JUNK), 'strict');
    expect(r.errors.length).toBeGreaterThan(5);
    expect(r.errors.join('\n')).toMatch(/read\.caching: not a valid timestamp/);
    expect(r.errors.join('\n')).toMatch(/quiz\.caching: needs whole numbers/);
    expect(r.errors.join('\n')).toMatch(/somethingNew: unexpected field/);
  });

  it('requires all four maps', () => {
    expect(parseProgress({ read: {} }, 'strict').errors).toEqual(expect.arrayContaining(['solved: missing', 'quiz: missing', 'bookmarks: missing']));
  });

  it('rejects non-objects', () => {
    expect(parseProgress([], 'strict').errors).toEqual(['progress data must be an object']);
    expect(parseProgress('x', 'strict').errors.length).toBe(1);
  });

  it('rejects unexpected fields inside a quiz record', () => {
    const r = parseProgress({ read: {}, solved: {}, bookmarks: {}, quiz: { a1: { correct: 1, total: 2, secret: 'x' } } }, 'strict');
    expect(r.errors).toEqual(['quiz.a1.secret: unexpected field']);
  });
});
