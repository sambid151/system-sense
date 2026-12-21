import { describe, expect, it } from 'vitest';
import { backupFilename, createBackup, digestProgress, MAX_BACKUP_CHARS, parseBackup, serializeBackup } from './backup';
import { emptyProgress } from './progressData';
import { V1_PARTIAL, V2_FULL } from './progressFixtures';

const goodFile = () => createBackup(V2_FULL, new Date('2026-12-21T10:30:00.000Z'));
const text = (o: unknown) => JSON.stringify(o);
const reject = (input: string, code: string) => {
  const r = parseBackup(input);
  if (r.ok) throw new Error('expected the file to be rejected');
  expect(r.code).toBe(code);
  return r;
};

describe('export', () => {
  it('writes a versioned, self-describing file', () => {
    const file = goodFile();
    expect(file).toMatchObject({ app: 'systemsense', kind: 'progress-backup', formatVersion: 1, schemaVersion: 2, exportedAt: '2026-12-21T10:30:00.000Z' });
    expect(file.data).toEqual(V2_FULL);
  });

  it('serialises to pretty JSON ending in a newline', () => {
    const s = serializeBackup(goodFile());
    expect(s.endsWith('}\n')).toBe(true);
    expect(JSON.parse(s)).toEqual(goodFile());
  });

  it('names the file with the local date', () => {
    expect(backupFilename(new Date(2026, 11, 21, 23, 59))).toBe('systemsense-progress-2026-12-21.json');
    expect(backupFilename(new Date(2027, 0, 5))).toBe('systemsense-progress-2027-01-05.json');
  });

  it('round-trips through import with every value preserved', () => {
    const r = parseBackup(serializeBackup(goodFile()));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data).toEqual(V2_FULL);
      expect(r.schemaVersion).toBe(2);
      expect(r.exportedAt?.toISOString()).toBe('2026-12-21T10:30:00.000Z');
    }
  });

  it('round-trips an empty record', () => {
    const r = parseBackup(serializeBackup(createBackup(emptyProgress())));
    expect(r.ok && r.data).toEqual(emptyProgress());
  });
});

describe('import validation', () => {
  it('accepts a file whose data is the older v1 shape', () => {
    const r = parseBackup(text({ ...goodFile(), schemaVersion: 1, data: V1_PARTIAL }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual({ ...V1_PARTIAL, lastVisit: null });
  });

  it('rejects text that is not JSON, including a truncated file', () => {
    reject('not json', 'not-json');
    reject(serializeBackup(goodFile()).slice(0, 80), 'not-json');
    reject('', 'not-json');
  });

  it.each([['an array', '[]'], ['a string', '"x"'], ['null', 'null'], ['a number', '7']])('rejects %s', (_n, raw) => {
    reject(raw, 'not-a-backup');
  });

  it('rejects someone else\'s JSON', () => {
    reject(text({ name: 'package', version: '1.0.0' }), 'not-a-backup');
    reject(text({ ...goodFile(), app: 'other' }), 'not-a-backup');
    reject(text({ ...goodFile(), kind: 'settings' }), 'not-a-backup');
  });

  it('refuses files from a newer format or schema with an actionable message', () => {
    expect(reject(text({ ...goodFile(), formatVersion: 2 }), 'newer-format').message).toMatch(/newer version/);
    expect(reject(text({ ...goodFile(), schemaVersion: 3 }), 'newer-schema').message).toMatch(/newer format/);
  });

  it.each([[0], [-1], [1.5], ['1'], [null]])('rejects an unreadable version header (%s)', (v) => {
    reject(text({ ...goodFile(), formatVersion: v }), 'invalid-data');
    reject(text({ ...goodFile(), schemaVersion: v }), 'invalid-data');
  });

  it('rejects the whole file if any entry is invalid, and says which', () => {
    const f = goodFile();
    const r = reject(text({ ...f, data: { ...f.data, read: { ...f.data.read, caching: 'Tuesday' } } }), 'invalid-data');
    expect(r.message).toMatch(/nothing was imported/);
    expect(r.details).toContain('read.caching: not a valid timestamp');
  });

  it('rejects unexpected fields at every level', () => {
    reject(text({ ...goodFile(), extra: 1 }), 'invalid-data');
    reject(text({ ...goodFile(), data: { ...V2_FULL, extra: 1 } }), 'invalid-data');
  });

  it('rejects a missing or non-object data section and a bad date', () => {
    const { data: _data, ...noData } = goodFile();
    reject(text(noData), 'invalid-data');
    reject(text({ ...goodFile(), data: 'x' }), 'invalid-data');
    reject(text({ ...goodFile(), exportedAt: 12345 }), 'invalid-data');
  });

  it('rejects oversized files before parsing them', () => {
    reject(' '.repeat(MAX_BACKUP_CHARS + 1), 'too-large');
  });

  it('limits how many problems it reports', () => {
    const read: Record<string, string> = {};
    for (let i = 0; i < 50; i++) read[`k${i}`] = 'bad';
    const r = reject(text({ ...goodFile(), data: { ...V2_FULL, read } }), 'invalid-data');
    expect(r.details.length).toBeLessThanOrEqual(5);
  });

  it('treats file contents strictly as data: nothing is executed and nothing leaks into Object.prototype', () => {
    const hostile = `{"app":"systemsense","kind":"progress-backup","formatVersion":1,"schemaVersion":2,"exportedAt":"2026-12-21T00:00:00Z","data":{"read":{"__proto__":1766300000000,"constructor":1766300000000},"solved":{},"quiz":{},"bookmarks":{},"lastVisit":null}}`;
    const r = parseBackup(hostile);
    expect(r.ok).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const script = parseBackup(text({ ...goodFile(), data: { ...V2_FULL, read: { '<script>alert(1)</script>': 1766300000000 } } }));
    expect(script.ok).toBe(false);
  });

  it('does not mistake a dangerous-looking exportedAt for a date', () => {
    const r = parseBackup(text({ ...goodFile(), exportedAt: '<img src=x onerror=alert(1)>' }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.exportedAt).toBeNull();
  });
});

describe('digestProgress', () => {
  const concepts = [{ slug: 'load-balancing', simId: 'lb' }, { slug: 'caching', simId: 'cache' }, { slug: 'quorums' }];
  const labs = ['lb', 'cache'];

  it('counts against the catalog, including finished concepts', () => {
    const d = digestProgress(
      { read: { 'load-balancing': 1, caching: 1, gone: 1 }, solved: { lb: 1, 'build:photo-app': 1, removed: 1 }, quiz: { 'load-balancing': { correct: 3, total: 3 }, caching: { correct: 1, total: 3 } }, bookmarks: { quorums: 1, gone: 1 }, lastVisit: null },
      concepts,
      labs,
    );
    expect(d).toMatchObject({ conceptsRead: 2, conceptsDone: 1, labsSolved: 1, buildScenarios: 1, quizzesAttempted: 2, quizzesPerfect: 1, bookmarks: 1, empty: false });
    expect(d.unrecognised).toBe(3);
  });

  it('flags an empty record', () => {
    expect(digestProgress(emptyProgress(), concepts, labs).empty).toBe(true);
  });
});
