import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for vertical vs horizontal scaling, reverse proxy, autoscaling and write policies. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

const Stall = ({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect x="0" y="26" width="90" height="46" rx="4" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
    <path d="M-6 26 L45 0 L96 26 Z" fill="var(--primary)" />
    <rect x="8" y="40" width="74" height="8" rx="2" fill="var(--primary-strong)" />
  </g>
);

export function TeaStallIllustration() {
  return (
    <IllustrationFrame
      label="A queue at a tea stall. The owner chooses between a stronger helper with a huge kettle and several stalls side by side."
      caption="Customers queue up (1) and the owner must decide (2): a stronger helper with a bigger kettle (3), or more stalls side by side (4). Kettles only come so big (5); stalls need someone to direct people."
    >
      {(t) => (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Person key={i} x={50 + i * 34} y={230} color={['#0ea5e9', '#ec4899', '#f97316', '#14b8a6'][i]} scale={1.2} />
          ))}
          <Caption x={100} y={295}>{t('Customers', 'Requests')}</Caption>
          <Badge x={40} y={190} n={1} />

          <Person x={250} y={225} color="#6d28d9" scale={1.7} />
          <text x="250" y="170" textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--warn-text)">?</text>
          <Caption x={250} y={295}>{t('Owner decides', 'Capacity plan')}</Caption>
          <Badge x={212} y={180} n={2} />
          <Arrow d="M285 205 Q 320 120 400 105" />
          <Arrow d="M285 250 Q 330 330 400 340" color="var(--accent)" />

          <Card x={415} y={40} w={340} h={170} />
          <Person x={500} y={130} color="#7c3aed" scale={2.2} />
          <path d="M575 110 h80 q10 0 8 50 q-4 22 -28 22 h-40 q-24 0 -28 -22 q-2 -50 8 -50 z" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <path d="M655 125 q34 6 30 34" fill="none" stroke="var(--primary)" strokeWidth="6" />
          <Caption x={545} y={232}>{t('Stronger helper', 'Bigger server')}</Caption>
          <Badge x={415} y={40} n={3} />
          <Card x={690} y={52} w={56} h={34} color="var(--danger)" fill="var(--surface)" />
          <Caption x={718} y={74} size={13} color="var(--danger)">MAX</Caption>
          <Badge x={750} y={96} n={5} />
          <Caption x={690} y={232} size={13} color="var(--danger)">{t('Biggest kettle', 'Hardware limit')}</Caption>

          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Person x={465 + i * 120} y={305} color="#059669" scale={1.3} />
              <Stall x={420 + i * 120} y={315} />
            </g>
          ))}
          <Caption x={590} y={420}>{t('More stalls', 'More servers')}</Caption>
          <Badge x={415} y={300} n={4} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function ReceptionIllustration() {
  return (
    <IllustrationFrame
      label="A visitor arrives at a reception desk, where ID is checked and simple questions are answered; other visitors are sent to private rooms."
      caption="A visitor (1) only ever meets the receptionist (2). ID is checked at the door (5), common questions are answered from a leaflet (3), and the rest are sent to the right room (4), whose number stays private."
    >
      {(t) => (
        <>
          <Person x={80} y={250} color="#0ea5e9" scale={1.8} />
          <Caption x={80} y={335}>{t('Visitor', 'Client')}</Caption>
          <Badge x={45} y={195} n={1} />
          <Arrow d="M118 255 H250" />

          <Card x={150} y={120} w={70} h={56} color="var(--warn)" fill="var(--surface)" />
          <text x="185" y="158" textAnchor="middle" fontSize="28">🪪</text>
          <Caption x={185} y={105} size={13}>{t('ID check', 'TLS and access')}</Caption>
          <Badge x={222} y={122} n={5} />

          <Person x={330} y={215} color="#6d28d9" scale={1.8} />
          <rect x="260" y="255" width="150" height="70" rx="10" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <Caption x={335} y={350}>{t('Receptionist', 'Reverse proxy')}</Caption>
          <Badge x={412} y={255} n={2} />

          <Card x={285} y={50} w={100} h={74} color="var(--accent)" fill="var(--surface)" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M300 ${70 + i * 16} H370`} stroke="var(--muted)" strokeWidth="3" />
          ))}
          <Caption x={335} y={40} size={13}>{t('Leaflet at the desk', 'Cached response')}</Caption>
          <Badge x={392} y={62} n={3} />

          <rect x="520" y="60" width="250" height="330" rx="14" fill="none" stroke="var(--border)" strokeWidth="3" strokeDasharray="8 8" />
          <Caption x={645} y={415} size={13} color="var(--muted)">{t('Staff only', 'Private network')}</Caption>
          {[0, 1].map((i) => (
            <g key={i}>
              <Card x={560} y={90 + i * 160} w={170} h={110} color="var(--accent)" fill="var(--accent-soft)" />
              <Person x={645} y={130 + i * 160} color="#059669" scale={1.3} />
              <Caption x={645} y={190 + i * 160} size={13}>{t(i ? 'Room 12' : 'Room 7', `Backend ${i + 1}`)}</Caption>
            </g>
          ))}
          <Badge x={560} y={90} n={4} />
          <Arrow d="M415 265 Q 480 190 550 160" color="var(--accent)" />
          <Arrow d="M415 290 Q 480 320 550 305" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function SaleCountersIllustration() {
  return (
    <IllustrationFrame
      label="A shop on a sale day: a manager watches the queue, opens a new counter whose cashier is still setting up, and one counter stands idle."
      caption="The queue (1) tells the manager (2) to open another counter (3). The new cashier needs time to set up (4), so the queue keeps growing for a while. A counter left open with nobody to serve costs money (5)."
    >
      {(t) => (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Person key={i} x={50 + i * 34} y={90} color={['#0ea5e9', '#ec4899', '#f97316', '#14b8a6', '#8b5cf6'][i]} scale={1.1} />
          ))}
          <Caption x={118} y={150}>{t('Queue length', 'Metric')}</Caption>
          <Badge x={38} y={55} n={1} />

          <Person x={130} y={270} color="#6d28d9" scale={1.7} />
          <rect x="150" y="260" width="22" height="28" rx="2" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
          <Caption x={130} y={350}>{t('Shop manager', 'Autoscaler')}</Caption>
          <Badge x={90} y={225} n={2} />
          <Arrow d="M120 170 V225" />
          <Arrow d="M180 270 H290" color="var(--accent)" />

          <Person x={350} y={245} color="#059669" scale={1.4} />
          <Card x={305} y={265} w={95} h={60} color="var(--accent)" fill="var(--accent-soft)" />
          <Caption x={352} y={350}>{t('Open a counter', 'Scale out')}</Caption>
          <Badge x={300} y={225} n={3} />

          <Person x={505} y={245} color="#f59e0b" scale={1.4} />
          <Card x={460} y={265} w={95} h={60} color="var(--warn)" fill="var(--surface)" dashed />
          <text x="560" y="225" textAnchor="middle" fontSize="28">⏳</text>
          <Caption x={507} y={350}>{t('Still setting up', 'Boot time')}</Caption>
          <Badge x={455} y={225} n={4} />

          <Card x={620} y={265} w={95} h={60} color="var(--muted)" fill="var(--surface-2)" />
          <text x="668" y="240" textAnchor="middle" fontSize="28">💸</text>
          <Caption x={668} y={350}>{t('Idle counter', 'Scale in')}</Caption>
          <Badge x={722} y={265} n={5} />
          <Caption x={400} y={420} size={13} color="var(--muted)">{t('Open too late and people leave; keep all open and money is wasted.', 'Too slow drops requests; too generous wastes money.')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}

export function ShopNotebooksIllustration() {
  return (
    <IllustrationFrame
      label="A shopkeeper writes a sale on a counter pad and copies it to the account book, while a pad that goes missing takes uncopied sales with it."
      caption="A sale happens (1) and the shopkeeper (2) notes it on the counter pad (3), then in the account book (4): at once, or in a batch tonight. If the pad is lost first (5), sales not yet copied are gone."
    >
      {(t) => (
        <>
          <Person x={80} y={220} color="#0ea5e9" scale={1.6} />
          <rect x="96" y="220" width="34" height="24" rx="3" fill="var(--accent)" />
          <Caption x={80} y={300}>{t('A sale', 'Write')}</Caption>
          <Badge x={45} y={170} n={1} />
          <Arrow d="M140 225 H215" />

          <Person x={270} y={215} color="#6d28d9" scale={1.8} />
          <rect x="220" y="255" width="140" height="56" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <Caption x={290} y={340}>{t('Shopkeeper', 'Application')}</Caption>
          <Badge x={222} y={165} n={2} />
          <Arrow d="M320 215 Q 360 150 420 140" />

          <g transform="rotate(-6 480 140)">
            <rect x="430" y="80" width="100" height="120" rx="6" fill="#fff" stroke="var(--primary)" strokeWidth="3" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M442 ${108 + i * 22} H518`} stroke="#c4b5fd" strokeWidth="3" />
            ))}
          </g>
          <Caption x={480} y={232}>{t('Counter pad', 'Cache')}</Caption>
          <Badge x={430} y={80} n={3} />

          <rect x="630" y="70" width="120" height="140" rx="8" fill="var(--accent-strong)" />
          <rect x="644" y="78" width="98" height="124" rx="4" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M656 ${100 + i * 20} H730`} stroke="#86efac" strokeWidth="3" />
          ))}
          <Caption x={690} y={232}>{t('Account book', 'Database')}</Caption>
          <Badge x={750} y={70} n={4} />
          <Arrow d="M535 130 H620" color="var(--accent)" />
          <Caption x={578} y={118} size={12} color="var(--muted)">{t('now or tonight', 'now or later')}</Caption>

          <text x="480" y="330" textAnchor="middle" fontSize="54">🔥</text>
          <Arrow d="M480 242 V270" color="var(--danger)" dashed />
          <Caption x={480} y={370} color="var(--danger)">{t('Pad lost before copying', 'Cache crash: writes lost')}</Caption>
          <Badge x={430} y={300} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
