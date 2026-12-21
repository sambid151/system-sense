import { useMemo, useState } from 'react';
import type { SimProps } from '../types';
import { createRng } from '../lib/random';
import { ActionButton, Bar, Outcome, Segmented, SimShell, Slider, Toggle, useChallenge } from './kit';

/* ---------------------------------------------------------------- Short IDs */

export type IdScheme = 'random' | 'random-check' | 'counter';

export function shortIdStats(scheme: IdScheme, alphabet: number, length: number, urls: number) {
  const space = Math.pow(alphabet, length);
  // Birthday bound: expected colliding pairs ≈ n² / 2N.
  const expectedCollisions = (urls * urls) / (2 * space);
  const pAny = 1 - Math.exp(-expectedCollisions);
  const fits = urls <= space;
  const fill = Math.min(1, urls / space);
  if (scheme === 'counter') return { space, pAny: fits ? 0 : 1, lookups: 0, fits, minLength: Math.ceil(Math.log(urls) / Math.log(alphabet)) };
  if (scheme === 'random-check') return { space, pAny: fits ? 0 : 1, lookups: 1 / Math.max(1e-9, 1 - fill), fits, minLength: Math.ceil(Math.log(urls) / Math.log(alphabet)) };
  return { space, pAny, lookups: 0, fits, minLength: Math.ceil(Math.log(urls) / Math.log(alphabet)) };
}

const fmt = (n: number) => (n >= 1e15 ? n.toExponential(1) : n >= 1e9 ? `${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n.toLocaleString());

function sampleId(scheme: IdScheme, alphabet: number, length: number, i: number) {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, alphabet);
  if (scheme === 'counter') {
    let n = 125_000_000 + i;
    let s = '';
    while (n > 0) {
      s = chars[n % alphabet] + s;
      n = Math.floor(n / alphabet);
    }
    return s.padStart(length, chars[0]).slice(-length);
  }
  const rng = createRng(i * 7 + length);
  return Array.from({ length }, () => chars[rng.int(alphabet)]).join('');
}

export function ShortIdSim({ onSolve }: SimProps) {
  const [scheme, setScheme] = useState<IdScheme>('random');
  const [alphabet, setAlphabet] = useState(62);
  const [length, setLength] = useState(6);
  const [urlsExp, setUrlsExp] = useState(8); // 10^8 = 100M
  const urls = Math.pow(10, urlsExp);
  const r = shortIdStats(scheme, alphabet, length, urls);
  const solved = useChallenge(urls >= 1e8 && length <= 7 && r.pAny === 0 && r.lookups === 0, onSolve);

  return (
    <SimShell
      challenge="Support 100 million links with IDs of 7 characters or fewer, with zero chance of collision and no extra database check per new link."
      solved={solved}
      onReset={() => { setScheme('random'); setAlphabet(62); setLength(6); setUrlsExp(8); }}
      controls={
        <>
          <Segmented label="ID scheme" value={scheme} onChange={setScheme} options={[{ value: 'random', label: 'Random' }, { value: 'random-check', label: 'Random + check DB' }, { value: 'counter', label: 'Counter → base62' }]} />
          <Segmented label="Alphabet" value={String(alphabet) as '10' | '16' | '36' | '62'} onChange={(v) => setAlphabet(Number(v))} options={[{ value: '10', label: '0-9' }, { value: '16', label: 'hex' }, { value: '36', label: 'a-z0-9' }, { value: '62', label: 'base62' }]} />
          <Slider label="ID length" value={length} min={4} max={12} onChange={setLength} format={(v) => `${v} chars`} />
          <Slider label="Links stored" value={urlsExp} min={3} max={10} step={1} onChange={setUrlsExp} format={(v) => fmt(10 ** v)} />
        </>
      }
      metrics={[
        { label: 'ID space', value: fmt(r.space), tone: r.fits ? 'good' : 'bad' },
        { label: 'P(any collision)', value: r.pAny === 0 ? '0' : r.pAny > 0.999 ? '≈100%' : `${(r.pAny * 100).toPrecision(2)}%`, tone: r.pAny === 0 ? 'good' : r.pAny < 0.01 ? 'warn' : 'bad' },
        { label: 'DB checks / link', value: r.lookups ? r.lookups.toFixed(2) : '0', tone: r.lookups ? 'warn' : 'good' },
        { label: 'Shortest possible', value: `${r.minLength} chars` },
      ]}
      hint="A counter can be split into ranges handed to each server (1–1M, 1M–2M, …), so servers never coordinate per link. The cost: IDs are guessable and reveal how many links exist."
    >
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <code key={i} className="rounded-lg border border-line bg-surface-2 px-2 py-1 font-mono text-sm text-ink">
            sho.rt/{sampleId(scheme, alphabet, length, i)}
          </code>
        ))}
      </div>
      <Outcome>
        {!r.fits
          ? 'There are more links than possible codes, so codes must repeat.'
          : r.lookups
            ? 'No duplicates are stored, at the price of a database check for every new link.'
            : r.pAny > 0
              ? 'Random codes can clash long before the space is full.'
              : 'A counter never repeats, so no check is needed. The codes are guessable.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Feed fan-out */

export type FeedStrategy = 'push' | 'pull' | 'hybrid';

export function feedCost(strategy: FeedStrategy, celebFollowers: number, threshold: number) {
  const normalFollowers = 200;
  const normalPostsPerSec = 2000;
  const celebs = 3;
  const followeesPerUser = 300;
  const celebsFollowedPerUser = 2;
  const pushNormal = strategy === 'push' || (strategy === 'hybrid' && normalFollowers <= threshold);
  const pushCeleb = strategy === 'push' || (strategy === 'hybrid' && celebFollowers <= threshold);
  // Peak write rate: normal posts every second, plus one celebrity post landing in the same second.
  const peakWrites = (pushNormal ? normalPostsPerSec * normalFollowers : normalPostsPerSec) + (pushCeleb ? celebFollowers : 1) * Math.min(celebs, 1);
  const pulledAccounts = (pushNormal ? 0 : followeesPerUser - celebsFollowedPerUser) + (pushCeleb ? 0 : celebsFollowedPerUser);
  const readMs = 8 + pulledAccounts * 0.6; // one precomputed timeline read, plus a fetch-and-merge per pulled account
  return { peakWrites, readMs, pushNormal, pushCeleb };
}

export function FeedFanoutSim({ onSolve }: SimProps) {
  const [strategy, setStrategy] = useState<FeedStrategy>('push');
  const [celebFollowers, setCelebFollowers] = useState(7); // 10^7
  const [thresholdExp, setThresholdExp] = useState(4);
  const r = feedCost(strategy, 10 ** celebFollowers, 10 ** thresholdExp);
  const solved = useChallenge(celebFollowers >= 7 && r.peakWrites <= 1_000_000 && r.readMs <= 50, onSolve);

  return (
    <SimShell
      challenge="With celebrities who have 10M+ followers, keep peak timeline writes at 1M/s or less and opening the feed at 50 ms or less."
      solved={solved}
      onReset={() => { setStrategy('push'); setCelebFollowers(7); setThresholdExp(4); }}
      controls={
        <>
          <Segmented label="Fan-out strategy" value={strategy} onChange={setStrategy} options={[{ value: 'push', label: 'Push (on write)' }, { value: 'pull', label: 'Pull (on read)' }, { value: 'hybrid', label: 'Hybrid' }]} />
          <Slider label="Celebrity followers" value={celebFollowers} min={4} max={8} onChange={setCelebFollowers} format={(v) => fmt(10 ** v)} />
          {strategy === 'hybrid' && <Slider label="Push only for accounts with ≤" value={thresholdExp} min={2} max={8} onChange={setThresholdExp} format={(v) => `${fmt(10 ** v)} followers`} />}
          <p className="text-xs text-muted">2,000 posts/s from normal users with 200 followers each. Each reader follows 300 accounts, including 2 celebrities.</p>
        </>
      }
      metrics={[
        { label: 'Peak writes', value: `${fmt(r.peakWrites)}/s`, tone: r.peakWrites <= 1e6 ? 'good' : 'bad' },
        { label: 'Feed open', value: `${r.readMs.toFixed(0)} ms`, tone: r.readMs <= 50 ? 'good' : 'bad' },
        { label: 'Normal posts', value: r.pushNormal ? 'pushed' : 'pulled' },
        { label: 'Celebrity posts', value: r.pushCeleb ? 'pushed' : 'pulled' },
      ]}
    >
      <div className="space-y-3">
        <Bar label="Writes/s" value={Math.min(r.peakWrites, 2e7) / 1e6} max={20} suffix="M" tone={r.peakWrites <= 1e6 ? 'accent' : 'danger'} />
        <Bar label="Read ms" value={r.readMs} max={250} tone={r.readMs <= 50 ? 'accent' : 'danger'} />
        <p className="text-xs text-muted">
          Push copies each new post into every follower’s timeline (cheap reads, expensive writes). Pull builds the timeline when someone opens it (cheap writes, expensive reads).
        </p>
      </div>
      <Outcome>
        {r.peakWrites > 1e6
          ? 'A single celebrity post is copied into millions of timelines at once.'
          : r.readMs > 50
            ? 'Opening the feed has to fetch from many accounts and merge them.'
            : 'Writes stay bounded and the feed opens quickly.'}
      </Outcome>
    </SimShell>
  );
}

/* ---------------------------------------------------------------- Chat delivery */

export interface ChatOptions {
  acks: boolean;
  sequence: boolean;
  inbox: boolean;
  drop: number;
  seed: number;
}

export function runChat(o: ChatOptions) {
  const rng = createRng(o.seed);
  const messages = ['Hey!', 'Are you free tonight?', 'Dinner at 8?', 'At the new place', 'I booked a table', 'Bring Sam too', 'See you there', '🙂'];
  // Bob is offline while messages 3-5 are sent.
  const offline = (i: number) => i >= 2 && i <= 4;
  const arrivals: { seq: number; at: number }[] = [];
  messages.forEach((_, i) => {
    let sentAt = i * 10;
    let delivered = false;
    for (let attempt = 0; attempt < (o.acks ? 6 : 1) && !delivered; attempt++) {
      const lost = rng.chance(o.drop);
      if (!lost) {
        if (offline(i) && !o.inbox) {
          // Nobody is connected and the server keeps nothing: the message is gone.
        } else {
          const delay = 1 + rng.int(25); // network can reorder messages
          const at = offline(i) ? 60 + delay : sentAt + delay;
          arrivals.push({ seq: i, at });
          delivered = true;
          if (o.acks && rng.chance(o.drop)) delivered = false; // ack lost: sender retries, Bob gets a duplicate
        }
      }
      sentAt += 15;
    }
  });
  arrivals.sort((a, b) => a.at - b.at);
  let shown = arrivals.map((a) => a.seq);
  if (o.sequence) shown = [...new Set(shown)].sort((a, b) => a - b);
  const unique = new Set(shown);
  const lost = messages.length - unique.size;
  const duplicates = shown.length - unique.size;
  const outOfOrder = shown.some((s, i) => i > 0 && s < shown[i - 1]);
  return { messages, shown, lost, duplicates, outOfOrder };
}

export function ChatDeliverySim({ onSolve }: SimProps) {
  const [acks, setAcks] = useState(false);
  const [sequence, setSequence] = useState(false);
  const [inbox, setInbox] = useState(false);
  const [drop, setDrop] = useState(20);
  const [seed, setSeed] = useState(1);
  const [ran, setRan] = useState(false);
  const r = useMemo(() => runChat({ acks, sequence, inbox, drop: drop / 100, seed }), [acks, sequence, inbox, drop, seed]);
  const perfect = r.lost === 0 && r.duplicates === 0 && !r.outOfOrder;
  const solved = useChallenge(ran && drop >= 20 && perfect, onSolve);
  const change = (fn: () => void) => { fn(); setRan(false); };

  return (
    <SimShell
      challenge="With 20%+ packet loss and Bob offline for part of the chat, Bob must see all 8 messages exactly once, in the right order."
      solved={solved}
      onReset={() => { setAcks(false); setSequence(false); setInbox(false); setRan(false); }}
      controls={
        <>
          <Toggle label="Acks + resend" description="Alice's app resends until the server confirms." checked={acks} onChange={(v) => change(() => setAcks(v))} />
          <Toggle label="Sequence numbers" description="Each message carries a number; Bob's app sorts and drops repeats." checked={sequence} onChange={(v) => change(() => setSequence(v))} />
          <Toggle label="Server inbox" description="Store messages for offline users and deliver them when they reconnect." checked={inbox} onChange={(v) => change(() => setInbox(v))} />
          <Slider label="Packet loss" value={drop} min={0} max={40} onChange={(v) => change(() => setDrop(v))} format={(v) => `${v}%`} />
          <ActionButton onClick={() => { setSeed((s) => s + 1); setRan(true); }}>Send the conversation</ActionButton>
        </>
      }
      metrics={[
        { label: 'Lost', value: ran ? r.lost : '—', tone: r.lost ? 'bad' : 'good' },
        { label: 'Duplicates', value: ran ? r.duplicates : '—', tone: r.duplicates ? 'bad' : 'good' },
        { label: 'Order', value: ran ? (r.outOfOrder ? 'jumbled' : 'correct') : '—', tone: r.outOfOrder ? 'bad' : 'good' },
        { label: 'Bob offline for', value: 'msgs 3–5' },
      ]}
    >
      {ran ? (
        <div className="mx-auto max-w-sm space-y-1.5 rounded-2xl border border-line bg-surface-2 p-3">
          <p className="text-center text-xs text-muted">Bob’s screen</p>
          {r.shown.map((seq, i) => (
            <div key={i} className="flex">
              <span className="rounded-2xl rounded-bl-sm bg-primary-fill px-3 py-1.5 text-sm text-on-primary">
                {r.messages[seq]} <span className="text-xs opacity-70">#{seq + 1}</span>
              </span>
            </div>
          ))}
          {r.shown.length === 0 && <p className="text-center text-sm text-muted">Nothing arrived.</p>}
        </div>
      ) : (
        <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted">Choose the delivery features, then send the conversation.</div>
      )}
      <Outcome>
        {!ran
          ? 'Nothing has been sent yet.'
          : perfect
            ? 'Bob sees every message once and in order.'
            : [r.lost ? 'some messages never arrived' : '', r.duplicates ? 'some appear twice' : '', r.outOfOrder ? 'the order is jumbled' : ''].filter(Boolean).join(', ') + '.'}
      </Outcome>
    </SimShell>
  );
}
