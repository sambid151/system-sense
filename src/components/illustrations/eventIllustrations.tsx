import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for publish/subscribe and dead-letter queues. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

/** A folded newspaper or a sealed letter, drawn flat. */
const Paper = ({ x, y }: { x: number; y: number }) => (
  <g>
    <rect x={x} y={y} width="44" height="32" rx="3" fill="#fff" stroke="var(--primary)" strokeWidth="2" />
    <path d={`M${x + 7} ${y + 9} h30 M${x + 7} ${y + 17} h30 M${x + 7} ${y + 24} h18`} stroke="var(--primary)" strokeWidth="2" />
  </g>
);

export function NewspaperIllustration() {
  return (
    <IllustrationFrame
      label="A publisher prints a paper once; a distribution office delivers a copy to each subscribing house, including a new one."
      caption="The publisher prints once (1) and hands it to the distribution office (2), which delivers a copy to each subscriber (3, 4). Someone new can subscribe (5) without the publisher changing anything."
    >
      {(t) => (
        <>
          <Card x={40} y={150} w={150} h={130} />
          <rect x="70" y="120" width="26" height="30" fill="var(--primary)" />
          <Paper x={93} y={200} />
          <Caption x={115} y={310}>{t('Publisher', 'Producer')}</Caption>
          <Badge x={40} y={150} n={1} />
          <Arrow d="M195 215 H285" />

          <Card x={300} y={160} w={160} h={115} color="var(--accent)" fill="var(--accent-soft)" />
          {[0, 1, 2].map((i) => (
            <Paper key={i} x={316 + i * 45} y={195} />
          ))}
          <Caption x={380} y={305}>{t('Distribution office', 'Topic / broker')}</Caption>
          <Badge x={300} y={160} n={2} />

          {[
            { y: 40, name: ['Reader one', 'Email service'], n: 3, color: '#0ea5e9' },
            { y: 170, name: ['Reader two', 'Analytics'], n: 4, color: '#f97316' },
            { y: 300, name: ['New reader', 'New subscriber'], n: 5, color: '#ec4899' },
          ].map((house) => (
            <g key={house.n}>
              <path d={`M590 ${house.y + 34} L630 ${house.y + 4} L670 ${house.y + 34} V${house.y + 80} H590 Z`} fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray={house.n === 5 ? '7 6' : undefined} />
              <Person x={630} y={house.y + 52} color={house.color} />
              <Caption x={730} y={house.y + 55} size={13}>{t(house.name[0], house.name[1])}</Caption>
              <Badge x={590} y={house.y + 34} n={house.n} />
              <Arrow d={`M465 ${210 + (house.y - 170) * 0.15} Q 520 ${house.y + 55} 575 ${house.y + 55}`} color={house.n === 5 ? 'var(--warn)' : 'var(--accent)'} dashed={house.n === 5} />
            </g>
          ))}
        </>
      )}
    </IllustrationFrame>
  );
}

export function ReturnedMailIllustration() {
  return (
    <IllustrationFrame
      label="A postman tries to deliver a letter a few times, then puts it in a return tray that a clerk checks."
      caption="A letter cannot be delivered (1). The postman (2) tries a few more times (3), then drops it in the return tray (4) and carries on with the round. A clerk checks the tray (5), fixes the address and sends it again."
    >
      {(t) => (
        <>
          <Paper x={60} y={150} />
          <text x="82" y="138" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--danger-text)">✗</text>
          <Caption x={82} y={212}>{t('Letter', 'Message')}</Caption>
          <Badge x={55} y={150} n={1} />
          <Arrow d="M112 166 H190" />

          <Person x={240} y={160} color="#6d28d9" scale={1.8} />
          <rect x="255" y="162" width="36" height="28" rx="6" fill="var(--warn)" />
          <Caption x={240} y={245}>{t('Postman', 'Consumer')}</Caption>
          <Badge x={200} y={110} n={2} />

          <path d="M222 95 C 180 30, 320 30, 268 92" fill="none" stroke="var(--primary)" strokeWidth="3" strokeDasharray="7 6" />
          <path d="M268 92 l14 -8 l-2 18 z" fill="var(--primary)" />
          <Caption x={350} y={60} size={13}>{t('Try again', 'Retry')}</Caption>
          <Badge x={300} y={40} n={3} />

          <Arrow d="M300 185 Q 380 230 440 300" color="var(--warn)" />
          <path d="M410 310 h190 l-18 60 h-154 z" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="3" />
          <Paper x={440} y={318} />
          <Paper x={505} y={318} />
          <Caption x={505} y={405}>{t('Return tray', 'Dead-letter queue')}</Caption>
          <Badge x={410} y={310} n={4} />

          <Person x={680} y={300} color="#059669" scale={1.8} />
          <circle cx="640" cy="290" r="16" fill="none" stroke="var(--text)" strokeWidth="3" />
          <path d="M652 302 l12 12" stroke="var(--text)" strokeWidth="4" />
          <Caption x={680} y={405}>{t('Clerk checks', 'Operator fixes')}</Caption>
          <Badge x={722} y={250} n={5} />
          <Arrow d="M650 250 C 560 120, 430 120, 320 140" color="var(--accent)" dashed />
          <Caption x={520} y={135} size={13} color="var(--accent-strong)">{t('send again', 'replay')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}
