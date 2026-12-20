import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for two-phase commit, sagas and the outbox. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

export function GroupTripIllustration() {
  return (
    <IllustrationFrame
      label="An organiser asks three friends to promise their dates, then books for all or calls it off. A lost phone leaves them waiting."
      caption="The organiser (1) asks each friend to promise the dates (2). Only if all say yes is the trip booked (3); one no and it is called off (4). If the organiser’s phone is lost after the promises (5), friends are left holding dates."
    >
      {(t) => (
        <>
          <Person x={110} y={190} color="#6d28d9" scale={1.8} />
          <rect x="128" y="188" width="18" height="30" rx="4" fill="var(--text)" />
          <Caption x={110} y={275}>{t('Organiser', 'Coordinator')}</Caption>
          <Badge x={65} y={140} n={1} />

          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Person x={400} y={70 + i * 120} color={['#10b981', '#0ea5e9', '#f97316'][i]} scale={1.4} />
              <Card x={425} y={50 + i * 120} w={66} h={32} color="var(--accent-strong)" fill="var(--surface)" />
              <Caption x={458} y={71 + i * 120} size={13} color="var(--accent-strong)">“Yes”</Caption>
              <Arrow d={`M155 ${200} Q 260 ${90 + i * 120} 372 ${75 + i * 120}`} />
            </g>
          ))}
          <Caption x={440} y={430}>{t('Friends promise', 'Participants vote')}</Caption>
          <Badge x={372} y={45} n={2} />

          <Card x={580} y={70} w={190} h={66} color="var(--accent-strong)" fill="var(--accent-soft)" />
          <Caption x={675} y={100}>{t('Book for all', 'Commit')}</Caption>
          <Caption x={675} y={122} size={12} color="var(--muted)">{t('everyone said yes', 'all voted yes')}</Caption>
          <Badge x={580} y={70} n={3} />

          <Card x={580} y={175} w={190} h={66} color="var(--danger)" fill="var(--surface)" />
          <Caption x={675} y={205}>{t('Call it off', 'Abort')}</Caption>
          <Caption x={675} y={227} size={12} color="var(--muted)">{t('anyone said no', 'any no or timeout')}</Caption>
          <Badge x={580} y={175} n={4} />
          <Arrow d="M505 110 L572 103" color="var(--accent)" />
          <Arrow d="M505 200 L572 208" color="var(--danger)" dashed />

          <text x="120" y="360" textAnchor="middle" fontSize="42">📵</text>
          <Caption x={130} y={405} color="var(--danger)">{t('Phone lost', 'Coordinator fails')}</Caption>
          <Caption x={135} y={428} size={12} color="var(--muted)">{t('friends stay on hold', 'locks stay held')}</Caption>
          <Badge x={70} y={325} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

const VENDORS = [
  { x: 260, name: ['Venue', 'Step 1'], mark: '✓' },
  { x: 420, name: ['Caterer', 'Step 2'], mark: '✓' },
  { x: 580, name: ['Band', 'Step 3'], mark: '✗' },
];

export function WeddingPlannerIllustration() {
  return (
    <IllustrationFrame
      label="A planner books a venue, caterer and band one at a time. The band cancels, so earlier bookings are cancelled in reverse."
      caption="The planner (1) books vendors one at a time (2). When the band cancels (3), the caterer and then the venue are cancelled (4). The payment that cannot be taken back is made last (5)."
    >
      {(t) => (
        <>
          <Person x={90} y={170} color="#6d28d9" scale={1.8} />
          <rect x="108" y="172" width="24" height="30" rx="3" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
          <Caption x={95} y={255}>{t('Planner', 'Orchestrator')}</Caption>
          <Badge x={45} y={120} n={1} />
          <Arrow d="M145 180 H250" />

          {VENDORS.map((v) => (
            <g key={v.x}>
              <Card x={v.x} y={140} w={130} h={90} color={v.mark === '✓' ? 'var(--accent-strong)' : 'var(--danger)'} fill={v.mark === '✓' ? 'var(--accent-soft)' : 'var(--surface)'} />
              <Caption x={v.x + 65} y={175}>{t(v.name[0], v.name[1])}</Caption>
              <text x={v.x + 65} y={212} textAnchor="middle" fontSize="26" fontWeight="700" fill={v.mark === '✓' ? 'var(--accent-strong)' : 'var(--danger)'}>{v.mark}</text>
            </g>
          ))}
          <Caption x={405} y={118}>{t('Book one at a time', 'Local transactions')}</Caption>
          <Badge x={260} y={140} n={2} />
          <Caption x={645} y={118} size={13} color="var(--danger)">{t('Band cancels', 'Failed step')}</Caption>
          <Badge x={712} y={140} n={3} />

          <Arrow d="M640 240 Q 565 310 495 242" color="var(--warn)" dashed />
          <Arrow d="M475 240 Q 400 310 335 242" color="var(--warn)" dashed />
          <Caption x={440} y={320} color="var(--warn)">{t('Cancel in reverse', 'Compensation')}</Caption>
          <Badge x={300} y={300} n={4} />

          <Card x={300} y={360} w={340} h={54} color="var(--primary)" fill="var(--surface)" />
          <text x="335" y="396" textAnchor="middle" fontSize="24">💳</text>
          <Caption x={490} y={394}>{t('Pay the balance last', 'Irreversible step last')}</Caption>
          <Badge x={300} y={360} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function ChequeRegisterIllustration() {
  return (
    <IllustrationFrame
      label="A numbered cheque is paid only once. A shop writes the sale and a note to send in one entry, and a clerk posts the notes."
      caption="A cheque carries a number (1), so presenting it twice pays once (2). The sale and ‘send a delivery note’ are written in one entry (3). A clerk works through the register (4) and the note arrives (5)."
    >
      {(t) => (
        <>
          <Card x={40} y={80} w={170} h={84} color="var(--primary)" fill="var(--surface)" />
          <Caption x={125} y={112} size={14}>Cheque #42</Caption>
          <path d="M60 130 h130 M60 146 h80" stroke="var(--muted)" strokeWidth="3" />
          <Caption x={125} y={190}>{t('Numbered cheque', 'Idempotency key')}</Caption>
          <Badge x={40} y={80} n={1} />

          <Card x={40} y={250} w={170} h={74} color="var(--accent-strong)" fill="var(--accent-soft)" />
          <Caption x={125} y={282}>{t('Paid once', 'Stored result')}</Caption>
          <Caption x={125} y={306} size={12} color="var(--muted)">{t('same number, same answer', 'retry gets the same reply')}</Caption>
          <Arrow d="M95 198 V242" />
          <Arrow d="M150 198 V242" color="var(--muted)" dashed />
          <Badge x={40} y={250} n={2} />

          <rect x="300" y="90" width="200" height="190" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <path d="M400 90 V280" stroke="var(--primary)" strokeWidth="2" />
          <text x="350" y="120" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">{t('Ledger', 'Data')}</text>
          <text x="450" y="120" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">{t('Register', 'Outbox')}</text>
          <text x="350" y="160" textAnchor="middle" fontSize="12" fill="var(--text)">Sale ₹500</text>
          <text x="450" y="160" textAnchor="middle" fontSize="12" fill="var(--text)">Send note</text>
          <rect x="310" y="142" width="180" height="28" rx="6" fill="none" stroke="var(--warn)" strokeWidth="2.5" />
          <Caption x={400} y={310}>{t('One entry, both facts', 'One transaction')}</Caption>
          <Badge x={300} y={90} n={3} />

          <Person x={590} y={200} color="#6d28d9" scale={1.7} />
          <rect x="605" y="200" width="30" height="22" rx="3" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
          <Arrow d="M508 190 H556" />
          <Caption x={590} y={285} size={13}>{t('Clerk posts notes', 'Outbox relay')}</Caption>
          <Badge x={548} y={145} n={4} />

          <path d="M680 190 l42 -32 l42 32 v54 h-84 z" fill="var(--surface)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <text x="722" y="228" textAnchor="middle" fontSize="24">✉️</text>
          <Arrow d="M632 190 Q 655 160 690 172" color="var(--accent)" />
          <Caption x={722} y={285} size={13}>{t('Note arrives', 'Consumer')}</Caption>
          <Badge x={764} y={165} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
