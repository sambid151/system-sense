import { describe, expect, it } from 'vitest';
import { groupResults, searchResults, type SearchResult } from './search';

const r = (kind: SearchResult['kind'], title: string, sub = '', also?: string): SearchResult => ({ kind, title, sub, also, to: `/${title}` });
const INDEX = [
  r('Lesson', 'Replication', 'copies of data'),
  r('Lesson', 'Sharding', 'split a cache across machines'),
  r('Lesson', 'Caching', 'keep answers nearby', 'the desk by the library'),
  r('Lab', 'Cache eviction lab', 'choose who leaves'),
  r('Term', 'Cache', 'a fast copy'),
];

describe('search results', () => {
  it('suggests only lessons before anything is typed', () => {
    expect(searchResults(INDEX, '  ', 12, 2).map((x) => x.title)).toEqual(['Replication', 'Sharding']);
  });

  it('puts title matches first and keeps each kind together', () => {
    expect(searchResults(INDEX, 'cach').map((x) => x.title)).toEqual(['Caching', 'Sharding', 'Cache eviction lab', 'Cache']);
  });

  it('leads with the kind that holds the best match', () => {
    expect(searchResults(INDEX, 'cache').map((x) => x.kind)).toEqual(['Lab', 'Term', 'Lesson']);
  });

  it('matches text that is not shown, and respects the limit', () => {
    expect(searchResults(INDEX, 'library').map((x) => x.title)).toEqual(['Caching']);
    expect(searchResults(INDEX, 'c', 3)).toHaveLength(3);
    expect(searchResults(INDEX, 'zzz')).toEqual([]);
  });

  it('numbers grouped results in display order, so arrow keys follow what is on screen', () => {
    const groups = groupResults(searchResults(INDEX, 'cach'));
    expect(groups.flatMap((g) => g.items.map((i) => i.index))).toEqual([0, 1, 2, 3]);
  });
});
