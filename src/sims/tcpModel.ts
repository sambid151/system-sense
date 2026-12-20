/**
 * A small TCP-like sender and receiver: numbered packets, a fixed window, cumulative
 * acknowledgements, a retransmission timer and fast retransmit. Time is in milliseconds.
 */

export type TcpMode = 'udp' | 'timeout' | 'fast';

export const TCP_PACKETS = 48;
export const TCP_RTT = 100;
export const TCP_TIMEOUT = 500;
/** Packets the path can hold at once; anything sent beyond this is dropped. */
export const TCP_CAPACITY = 20;
/** Packets (1-based) whose first copy the network loses when loss is on. */
export const TCP_LOST = [7, 22, 41];

export const TCP_TARGET_MS = 600;
export const TCP_TARGET_RESENDS = 3;

export type PacketState = 'first-try' | 'resent' | 'missing';

export interface TcpEvent {
  t: number;
  text: string;
  tone: 'good' | 'bad' | 'warn';
}

export interface TcpResult {
  /** When the last packet the receiver ever gets arrives. */
  time: number;
  resent: number;
  dropped: number;
  complete: boolean;
  packets: PacketState[];
  events: TcpEvent[];
}

type Wire = { at: number; kind: 'data' | 'ack'; n: number };

const oneWay = TCP_RTT / 2;
const LAST_MS = 60_000;

/** UDP never looks back: each packet is sent once, at a pace the path can carry. */
function runUdp(loss: boolean): TcpResult {
  const spacing = TCP_RTT / TCP_CAPACITY;
  const events: TcpEvent[] = [];
  const packets: PacketState[] = [];
  let time = 0;
  for (let i = 0; i < TCP_PACKETS; i++) {
    if (loss && TCP_LOST.includes(i + 1)) {
      packets.push('missing');
      events.push({ t: i * spacing, text: `Packet ${i + 1} lost on the way`, tone: 'bad' });
    } else {
      packets.push('first-try');
      time = i * spacing + oneWay;
    }
  }
  return { time, resent: 0, dropped: events.length, complete: events.length === 0, packets, events };
}

export function runTcp(mode: TcpMode, window: number, loss: boolean): TcpResult {
  if (mode === 'udp') return runUdp(loss);
  const wire: Wire[] = [];
  const events: TcpEvent[] = [];
  const got = new Set<number>();
  const resentSet = new Set<number>();
  const sent = new Set<number>();
  let time = 0;
  let now = 0;
  let resent = 0;
  let dropped = 0;
  let onTheWay = 0;

  const transmit = (n: number) => {
    const firstCopy = !sent.has(n);
    sent.add(n);
    if (!firstCopy) {
      resent++;
      resentSet.add(n);
    }
    const unlucky = loss && firstCopy && TCP_LOST.includes(n + 1);
    const overflow = onTheWay >= TCP_CAPACITY;
    if (unlucky || overflow) {
      dropped++;
      events.push({ t: now, text: `Packet ${n + 1} ${overflow ? 'dropped: the path is full' : 'lost on the way'}`, tone: 'bad' });
      return;
    }
    onTheWay++;
    wire.push({ at: now + oneWay, kind: 'data', n });
  };

  // Sender state: everything below `acked` is confirmed.
  let next = 0;
  let acked = 0;
  let duplicates = 0;
  let recoverUntil = 0;
  let timerAt = TCP_TIMEOUT;

  const fill = () => {
    while (next < TCP_PACKETS && next - acked < window) transmit(next++);
  };

  const resend = (n: number, why: string) => {
    events.push({ t: now, text: `Resend packet ${n + 1}: ${why}`, tone: 'warn' });
    timerAt = now + TCP_TIMEOUT;
    transmit(n);
  };

  fill();

  while (now < LAST_MS) {
    // Earliest thing to happen: an arrival, or the retransmission timer.
    let first = -1;
    for (let i = 0; i < wire.length; i++) if (first < 0 || wire[i].at < wire[first].at) first = i;
    const arrival = first < 0 ? Infinity : wire[first].at;
    const timer = acked < TCP_PACKETS ? timerAt : Infinity;
    if (arrival === Infinity && timer === Infinity) break;

    if (timer < arrival) {
      now = timer;
      duplicates = 0;
      recoverUntil = next;
      resend(acked, 'no acknowledgement in time');
      continue;
    }

    const msg = wire.splice(first, 1)[0];
    now = msg.at;

    if (msg.kind === 'data') {
      onTheWay--;
      if (!got.has(msg.n)) {
        got.add(msg.n);
        time = now;
      }
      let expected = 0;
      while (got.has(expected)) expected++;
      wire.push({ at: now + oneWay, kind: 'ack', n: expected });
      continue;
    }

    if (msg.n > acked) {
      acked = msg.n;
      duplicates = 0;
      timerAt = now + TCP_TIMEOUT;
      // A partial acknowledgement during recovery points straight at the next gap.
      if (acked < recoverUntil) resend(acked, 'the next gap');
      fill();
    } else if (msg.n === acked && acked < TCP_PACKETS) {
      duplicates++;
      if (mode === 'fast' && duplicates === 3 && acked >= recoverUntil) {
        recoverUntil = next;
        resend(acked, 'three repeated acknowledgements');
      }
    }
  }

  const packets: PacketState[] = Array.from({ length: TCP_PACKETS }, (_, i) => (!got.has(i) ? 'missing' : resentSet.has(i) ? 'resent' : 'first-try'));
  return { time, resent, dropped, complete: got.size === TCP_PACKETS, packets, events };
}

export const tcpSolved = (r: TcpResult, loss: boolean) => loss && r.complete && r.time <= TCP_TARGET_MS && r.resent <= TCP_TARGET_RESENDS;
