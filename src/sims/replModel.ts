import { createRng } from '../lib/random';

/** Leader–follower replication model. One tick = 100 ms. */
export type ReadRouting = 'followers' | 'read-your-writes' | 'leader';

export interface Follower {
  up: boolean;
  version: number;
  /** Changes in flight: applied once `now` reaches `at`. */
  pending: { version: number; at: number }[];
}

export interface ReplState {
  now: number;
  version: number;
  followers: Follower[];
  lastSaveAt: number;
  myReads: number;
  stale: number;
  leaderReads: number;
  followerReads: number;
  writes: number;
  log: { id: number; text: string; tone: 'good' | 'bad' | 'neutral' }[];
}

export const createRepl = (count: number): ReplState => ({
  now: 0,
  version: 1,
  followers: Array.from({ length: count }, () => ({ up: true, version: 1, pending: [] })),
  lastSaveAt: -1e9,
  myReads: 0,
  stale: 0,
  leaderReads: 0,
  followerReads: 0,
  writes: 0,
  log: [],
});

const addLog = (s: ReplState, text: string, tone: 'good' | 'bad' | 'neutral') => [{ id: s.log.length ? s.log[0].id + 1 : 1, text, tone }, ...s.log].slice(0, 30);
const stamp = (s: ReplState) => `t=${(s.now / 1000).toFixed(1)}s`;

export function replWrite(s: ReplState, lag: number, rng: ReturnType<typeof createRng>, mine: boolean): ReplState {
  const version = s.version + 1;
  const followers = s.followers.map((f) => ({ ...f, pending: [...f.pending, { version, at: s.now + lag * (0.8 + rng.next() * 0.4) }] }));
  return {
    ...s,
    version,
    followers,
    writes: s.writes + 1,
    lastSaveAt: mine ? s.now : s.lastSaveAt,
    log: mine ? addLog(s, `${stamp(s)}  you saved profile v${version} on the leader`, 'neutral') : s.log,
  };
}

const upIndexes = (s: ReplState) => s.followers.map((_, i) => i).filter((i) => s.followers[i].up);

export function replTick(s: ReplState, routing: ReadRouting, writesPerSec: number, lag: number, rng: ReturnType<typeof createRng>): ReplState {
  const now = s.now + 100;
  let next: ReplState = {
    ...s,
    now,
    followers: s.followers.map((f) => {
      if (!f.up) return f;
      const due = f.pending.filter((p) => p.at <= now);
      return { ...f, version: Math.max(f.version, ...due.map((p) => p.version)), pending: f.pending.filter((p) => p.at > now) };
    }),
  };
  if (writesPerSec > 0 && Math.floor((now * writesPerSec) / 1000) > Math.floor((s.now * writesPerSec) / 1000)) next = replWrite(next, lag, rng, false);
  // Other users read about three times a second.
  if (now % 300 === 0) {
    const toLeader = routing === 'leader' || !upIndexes(next).length;
    next = toLeader ? { ...next, leaderReads: next.leaderReads + 1 } : { ...next, followerReads: next.followerReads + 1 };
  }
  return next;
}

/** You read your own profile. Stale means you do not see your latest save. */
export function replRead(s: ReplState, routing: ReadRouting, rng: ReturnType<typeof createRng>): ReplState {
  const up = upIndexes(s);
  const useLeader = !up.length || routing === 'leader' || (routing === 'read-your-writes' && s.now - s.lastSaveAt < 5000);
  const f = useLeader ? -1 : rng.pick(up);
  const seen = useLeader ? s.version : s.followers[f].version;
  const isStale = seen < s.version;
  return {
    ...s,
    myReads: s.myReads + 1,
    stale: s.stale + (isStale ? 1 : 0),
    leaderReads: s.leaderReads + (useLeader ? 1 : 0),
    followerReads: s.followerReads + (useLeader ? 0 : 1),
    log: addLog(s, `${stamp(s)}  you read v${seen} from ${useLeader ? 'leader' : `follower ${f + 1}`}${isStale ? '  ✗ STALE' : '  ✓'}`, isStale ? 'bad' : 'good'),
  };
}

/** Taking a follower offline holds its changes; they replay after it returns. */
export function toggleFollower(s: ReplState, i: number): ReplState {
  return {
    ...s,
    followers: s.followers.map((f, j) => (j !== i ? f : f.up ? { ...f, up: false } : { ...f, up: true, pending: f.pending.map((p) => ({ ...p, at: Math.max(p.at, s.now + 500) })) })),
  };
}

/** Age in ms of the oldest change a follower has not applied yet. */
export function lagOf(s: ReplState, f: Follower, lag: number) {
  if (!f.pending.length) return 0;
  return Math.max(0, s.now - (Math.min(...f.pending.map((p) => p.at)) - lag));
}

export const followerShare = (s: ReplState) => (s.leaderReads + s.followerReads ? s.followerReads / (s.leaderReads + s.followerReads) : 0);
