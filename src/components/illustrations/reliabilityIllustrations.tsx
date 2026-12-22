import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for failover, stateless services, cache invalidation and the write-ahead log. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

export function UnderstudyIllustration() {
  return (
    <IllustrationFrame
      label="A theatre stage: the lead actor is ill, the director confirms it, and the understudy steps into the spotlight with the script learned."
      caption="The lead actor falls ill (1). The director confirms they cannot go on (2) and sends in the understudy (3), who has learned the lines (4). The lead must not walk back on halfway through (5)."
    >
      {(t) => (
        <>
          <rect x="40" y="300" width="720" height="34" rx="6" fill="#b98a5a" />
          <path d="M40 40 H760 V70 Q 700 90 640 70 Q 580 90 520 70 Q 460 90 400 70 Q 340 90 280 70 Q 220 90 160 70 Q 100 90 40 70 Z" fill="var(--primary-strong)" />
          <path d="M40 40 H90 Q 110 180 60 300 H40 Z" fill="var(--primary)" />
          <path d="M760 40 H710 Q 690 180 740 300 H760 Z" fill="var(--primary)" />
          <path d="M400 76 L300 300 H500 Z" fill="var(--warn)" opacity="0.14" />

          <Person x={150} y={250} color="#94a3b8" scale={1.9} />
          <text x="150" y="200" textAnchor="middle" fontSize="26">🤒</text>
          <Caption x={150} y={362}>{t('Lead actor, ill', 'Primary, failed')}</Caption>
          <Badge x={112} y={190} n={1} />

          <Person x={265} y={250} color="#6d28d9" scale={1.6} />
          <rect x="282" y="240" width="20" height="26" rx="2" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
          <Caption x={280} y={390}>{t('Director checks', 'Failover controller')}</Caption>
          <Badge x={265} y={196} n={2} />

          <Person x={400} y={245} color="#10b981" scale={2.1} />
          <Caption x={420} y={362}>{t('Understudy', 'Standby, promoted')}</Caption>
          <Badge x={355} y={180} n={3} />
          <Arrow d="M575 215 Q 500 160 440 200" color="var(--accent)" />

          <Card x={540} y={190} w={110} h={80} color="var(--accent)" fill="var(--surface)" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M556 ${208 + i * 14} H634`} stroke="var(--muted)" strokeWidth="3" />
          ))}
          <Caption x={595} y={362}>{t('Learned lines', 'Replicated data')}</Caption>
          <Badge x={650} y={190} n={4} />

          <Card x={250} y={412} w={300} h={40} color="var(--danger)" fill="var(--surface)" />
          <Caption x={400} y={438} size={14} color="var(--danger)">{t('Never two leads on stage', 'Split brain: two primaries')}</Caption>
          <Badge x={250} y={412} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

const COUNTERS = [120, 320, 520];

export function BankCountersIllustration() {
  return (
    <IllustrationFrame
      label="Three bank counters all read the same shared records, so a customer can be served at any of them. One clerk has gone home."
      caption="A customer shows their card (1) at any counter (2). The clerk looks the account up in the shared records (3). A clerk can go home and nothing is lost (4), unless something was kept only in their head (5)."
    >
      {(t) => (
        <>
          <Card x={240} y={36} w={320} h={84} color="var(--accent)" fill="var(--accent-soft)" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={262 + i * 48} y={52} width="36" height="30" rx="4" fill="var(--surface)" stroke="var(--accent-strong)" />
          ))}
          <Caption x={400} y={108}>{t('Shared records', 'External store')}</Caption>
          <Badge x={560} y={36} n={3} />

          {COUNTERS.map((x, i) => (
            <g key={x}>
              <Person x={x + 60} y={215} color={i === 2 ? '#94a3b8' : '#6d28d9'} scale={1.5} />
              <Card x={x} y={232} w={120} h={52} color={i === 2 ? 'var(--border)' : 'var(--primary)'} dashed={i === 2} />
              <Caption x={x + 60} y={264} size={13}>{t(`Counter ${i + 1}`, `Server ${i + 1}`)}</Caption>
              <Arrow d={`M${x + 60} 180 L${330 + i * 70} 128`} color={i === 2 ? 'var(--muted)' : 'var(--accent)'} dashed />
            </g>
          ))}
          <Badge x={320} y={232} n={2} />

          <Person x={380} y={360} color="#0ea5e9" scale={1.6} />
          <rect x="396" y="362" width="30" height="20" rx="3" fill="var(--warn)" />
          <Caption x={380} y={432}>{t('Customer with card', 'Request with token')}</Caption>
          <Badge x={340} y={322} n={1} />
          <Arrow d="M355 340 L210 292" />
          <Arrow d="M380 330 L380 292" />

          <Arrow d="M650 252 H720" color="var(--muted)" />
          <Caption x={690} y={305} size={13}>{t('Gone home', 'Server removed')}</Caption>
          <Badge x={742} y={232} n={4} />

          <ellipse cx="90" cy="150" rx="62" ry="34" fill="var(--surface)" stroke="var(--danger)" strokeWidth="2.5" />
          <circle cx="135" cy="188" r="5" fill="var(--danger)" />
          <text x="90" y="158" textAnchor="middle" fontSize="24">🧠</text>
          <path d="M52 176 L128 124" stroke="var(--danger)" strokeWidth="4" />
          <Caption x={96} y={352} size={13} color="var(--danger)">{t('Kept in a head', 'In-memory session')}</Caption>
          <Badge x={30} y={118} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function MenuBoardIllustration() {
  return (
    <IllustrationFrame
      label="The kitchen has run out of soup but the menu board outside still lists it, and a customer orders it."
      caption="The kitchen runs out of soup (1). Someone must tell the front (2) to wipe it off the menu board (3), or wait for tomorrow’s new board (4). Until then a customer orders a dish that is gone (5)."
    >
      {(t) => (
        <>
          <Card x={40} y={60} w={200} h={180} />
          <Person x={110} y={160} color="#6d28d9" scale={1.6} />
          <rect x="155" y="160" width="60" height="42" rx="6" fill="var(--muted)" />
          <path d="M145 168 h10 M215 168 h10" stroke="var(--muted)" strokeWidth="6" />
          <text x="185" y="190" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--danger-text)">✗</text>
          <Caption x={140} y={90}>{t('Soup is finished', 'Data updated')}</Caption>
          <Badge x={40} y={60} n={1} />

          <Arrow d="M248 130 H340" color="var(--accent)" />
          <text x="294" y="118" textAnchor="middle" fontSize="28">🔔</text>
          <Caption x={294} y={162} size={13}>{t('Tell the front', 'Invalidation')}</Caption>
          <Badge x={294} y={70} n={2} />

          <rect x="350" y="60" width="200" height="200" rx="10" fill="#2f2545" stroke="var(--primary)" strokeWidth="4" />
          <text x="450" y="94" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fff">MENU</text>
          <text x="450" y="132" textAnchor="middle" fontSize="16" fill="#e9e3ff">Dosa  60</text>
          <text x="450" y="166" textAnchor="middle" fontSize="16" fill="#fca5a5">Soup  40</text>
          <text x="450" y="200" textAnchor="middle" fontSize="16" fill="#e9e3ff">Tea  15</text>
          <Caption x={450} y={290}>{t('Menu board', 'Cache entry')}</Caption>
          <Badge x={550} y={60} n={3} />

          <Card x={610} y={80} w={140} h={130} color="var(--warn)" fill="var(--surface)" />
          <rect x="610" y="80" width="140" height="30" rx="8" fill="var(--warn)" />
          <text x="680" y="165" textAnchor="middle" fontSize="36" fontWeight="700" fill="var(--text)">+1</text>
          <Caption x={680} y={238} size={13}>{t('New board daily', 'TTL expiry')}</Caption>
          <Badge x={750} y={80} n={4} />

          <Person x={450} y={380} color="#0ea5e9" scale={1.6} />
          <Card x={510} y={335} w={190} h={52} color="var(--danger)" fill="var(--surface)" />
          <Caption x={605} y={367} size={14} color="var(--danger)">{t('“One soup, please”', 'Stale read')}</Caption>
          <Arrow d="M450 345 V300" color="var(--danger)" dashed />
          <Caption x={450} y={445}>{t('Orders a gone dish', 'Reader sees old data')}</Caption>
          <Badge x={700} y={335} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function OrderSpikeIllustration() {
  return (
    <IllustrationFrame
      label="A waiter gives an order to a chef, who puts a slip on a spike before cooking. A power cut happens while dishes are still unfinished."
      caption="An order comes in (1). The chef (2) puts a slip on the spike (3) before cooking, and plates dishes later (4). After a power cut (5), the slips show what was promised and still has to be cooked."
    >
      {(t) => (
        <>
          <Person x={90} y={210} color="#0ea5e9" scale={1.6} />
          <Card x={50} y={105} w={90} h={46} fill="var(--surface)" />
          <Caption x={95} y={133} size={13}>2 × dosa</Caption>
          <Caption x={90} y={290}>{t('An order', 'Change request')}</Caption>
          <Badge x={45} y={100} n={1} />
          <Arrow d="M130 210 H205" />

          <Person x={260} y={210} color="#6d28d9" scale={1.8} />
          <path d="M243 175 q17 -34 34 0 z" fill="#fff" stroke="var(--muted)" />
          <Caption x={260} y={290}>{t('Chef', 'Database')}</Caption>
          <Badge x={215} y={160} n={2} />
          <Arrow d="M298 190 H372" color="var(--accent)" />

          <path d="M440 70 V245" stroke="var(--text)" strokeWidth="5" />
          <rect x="405" y="245" width="70" height="14" rx="4" fill="var(--text)" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`rotate(${i % 2 ? 4 : -4} 440 ${110 + i * 46})`}>
              <rect x="392" y={92 + i * 46} width="96" height="36" rx="3" fill="#fff" stroke="var(--primary)" />
              <text x="440" y={115 + i * 46} textAnchor="middle" fontSize="12" fontWeight="700" fill="#1c1530">{['#41 ✓ done', '#42 ✓ done', '#43 to cook'][i]}</text>
            </g>
          ))}
          <Caption x={440} y={290}>{t('Slip on the spike', 'Log record')}</Caption>
          <Badge x={505} y={90} n={3} />

          <Arrow d="M500 200 H585" dashed />
          <ellipse cx="660" cy="215" rx="70" ry="22" fill="var(--surface)" stroke="var(--accent)" strokeWidth="3" />
          <text x="660" y="212" textAnchor="middle" fontSize="34">🍽️</text>
          <Caption x={660} y={290}>{t('Cooked dish', 'Data pages')}</Caption>
          <Badge x={730} y={180} n={4} />

          <path d="M392 325 l-30 52 h24 l-14 44 46 -62 h-26 l20 -34 z" fill="var(--warn)" />
          <Caption x={540} y={380} color="var(--warn)">{t('Power cut: read the slips', 'Crash: replay the log')}</Caption>
          <Badge x={340} y={340} n={5} />
          <Arrow d="M440 340 V305" color="var(--warn)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}
