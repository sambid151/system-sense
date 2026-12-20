import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for percentiles, tracing, SLOs and logging. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

export function GroupDinnerIllustration() {
  return (
    <IllustrationFrame
      label="Friends at a table wait while one forgotten dish holds everyone up, and a second cook starts it again."
      caption="A table places one order (1) for ten dishes (2). Most arrive quickly (3), but one is forgotten (4) and everyone waits for it. A second cook starting the late dish again (5) cuts the wait."
    >
      {(t) => (
        <>
          <ellipse cx="190" cy="250" rx="150" ry="48" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Person key={i} x={80 + i * 55} y={180 + (i % 2) * 6} color={['#0ea5e9', '#ec4899', '#f97316', '#14b8a6', '#8b5cf6'][i]} scale={1.1} />
          ))}
          <Caption x={190} y={330}>{t('The table', 'A page request')}</Caption>
          <Badge x={45} y={245} n={1} />

          {Array.from({ length: 9 }, (_, i) => (
            <text key={i} x={420 + (i % 3) * 46} y={110 + Math.floor(i / 3) * 44} textAnchor="middle" fontSize="28">🍛</text>
          ))}
          <Caption x={466} y={60}>{t('Ten dishes', 'Fan-out calls')}</Caption>
          <Badge x={398} y={80} n={2} />
          <Arrow d="M395 190 Q 340 205 315 230" color="var(--accent)" />
          <Caption x={466} y={240} size={13} color="var(--accent-strong)">{t('Most: 10 minutes', 'Median, p50')}</Caption>
          <Badge x={545} y={222} n={3} />

          <Card x={590} y={80} w={160} h={90} color="var(--danger)" fill="var(--surface)" />
          <text x="670" y="122" textAnchor="middle" fontSize="28">⏰</text>
          <Caption x={670} y={153} size={13} color="var(--danger)">{t('Forgotten: 40 min', 'Tail, p99')}</Caption>
          <Badge x={750} y={80} n={4} />
          <Arrow d="M590 165 Q 500 330 345 268" color="var(--danger)" dashed />

          <Person x={660} y={320} color="#6d28d9" scale={1.7} />
          <path d="M643 285 q17 -34 34 0 z" fill="#fff" stroke="var(--muted)" />
          <Caption x={660} y={400}>{t('Second cook', 'Hedged request')}</Caption>
          <Badge x={710} y={280} n={5} />
          <Arrow d="M660 270 V185" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

const HUBS = [
  { x: 190, name: 'Pickup', time: '1 h', slow: false },
  { x: 340, name: 'Sorting', time: '2 h', slow: false },
  { x: 490, name: 'Regional', time: '4 days', slow: true },
  { x: 640, name: 'Delivery', time: '3 h', slow: false },
];

export function ParcelTrackingIllustration() {
  return (
    <IllustrationFrame
      label="A parcel with a tracking number is scanned at each hub, and one hub holds it for days."
      caption="A parcel (1) carries a tracking number (2). Every hub scans it (3). One hub holds it for days (4). The tracking page lines up all the scans (5), so the delay is obvious."
    >
      {(t) => (
        <>
          <rect x="45" y="95" width="80" height="60" rx="6" fill="#d9a066" stroke="#8a5a2b" strokeWidth="2" />
          <path d="M85 95 V155 M45 125 H125" stroke="#8a5a2b" strokeWidth="3" />
          <Caption x={85} y={185}>{t('A parcel', 'A request')}</Caption>
          <Badge x={45} y={95} n={1} />
          <Card x={40} y={200} w={95} h={32} color="var(--primary)" fill="var(--surface)" />
          <Caption x={88} y={221} size={13} color="var(--primary)">#AX-42</Caption>
          <Caption x={88} y={255} size={13}>{t('Tracking number', 'Trace ID')}</Caption>
          <Badge x={40} y={200} n={2} />

          {HUBS.map((h) => (
            <g key={h.name}>
              <path d={`M${h.x} 130 l45 -30 l45 30 v60 h-90 z`} fill={h.slow ? 'var(--surface)' : 'var(--surface-2)'} stroke={h.slow ? 'var(--danger)' : 'var(--primary)'} strokeWidth="2.5" />
              <Caption x={h.x + 45} y={162} size={13}>{h.name}</Caption>
              <Caption x={h.x + 45} y={182} size={12} color={h.slow ? 'var(--danger)' : 'var(--muted)'}>{h.time}</Caption>
              <Arrow d={`M${h.x - 52} 140 H${h.x - 4}`} />
            </g>
          ))}
          <Caption x={385} y={78}>{t('Every hub scans it', 'Spans')}</Caption>
          <Badge x={340} y={130} n={3} />
          <Caption x={535} y={222} size={13} color="var(--danger)">{t('Stuck here', 'Slow span')}</Caption>
          <Badge x={580} y={130} n={4} />

          <Card x={180} y={280} w={560} h={140} />
          {[
            { y: 300, x: 200, w: 40, slow: false },
            { y: 328, x: 245, w: 50, slow: false },
            { y: 356, x: 300, w: 330, slow: true },
            { y: 384, x: 635, w: 70, slow: false },
          ].map((bar) => (
            <rect key={bar.y} x={bar.x} y={bar.y} width={bar.w} height="18" rx="4" fill={bar.slow ? 'var(--danger)' : 'var(--primary)'} />
          ))}
          <Caption x={460} y={445}>{t('Tracking page', 'Trace waterfall')}</Caption>
          <Badge x={180} y={280} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function DataPlanIllustration() {
  return (
    <IllustrationFrame
      label="A phone's monthly data allowance drains quickly from a stuck download or slowly from daily overuse, and a warning appears."
      caption="A data plan (1) gives a monthly allowance (2). A stuck download burns it in hours (3). A little too much every day also runs it out (4). The phone warns about both (5), not about one heavy evening."
    >
      {(t) => (
        <>
          <rect x="55" y="80" width="110" height="200" rx="16" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <rect x="92" y="92" width="36" height="6" rx="3" fill="var(--primary)" />
          <Caption x={110} y={150} size={14}>99.9%</Caption>
          <Caption x={110} y={310}>{t('The data plan', 'The objective')}</Caption>
          <Badge x={55} y={80} n={1} />

          <rect x="80" y="175" width="60" height="80" rx="6" fill="none" stroke="var(--accent-strong)" strokeWidth="3" />
          <rect x="84" y="213" width="52" height="38" rx="3" fill="var(--accent)" />
          <Caption x={110} y={340} size={13} color="var(--accent-strong)">{t('30 GB a month', 'Error budget')}</Caption>
          <Badge x={142} y={175} n={2} />

          <Card x={240} y={60} w={300} h={140} color="var(--danger)" fill="var(--surface)" />
          <path d="M260 85 L330 90 L350 180 L520 185" fill="none" stroke="var(--danger)" strokeWidth="4" />
          <Caption x={420} y={100} size={14} color="var(--danger)">{t('Stuck download', 'Fast burn')}</Caption>
          <Caption x={420} y={122} size={12} color="var(--muted)">{t('gone in hours', 'budget gone in hours')}</Caption>
          <Badge x={240} y={60} n={3} />

          <Card x={240} y={240} w={300} h={140} color="var(--warn)" fill="var(--surface)" />
          <path d="M260 265 L520 360" fill="none" stroke="var(--warn)" strokeWidth="4" />
          <Caption x={440} y={280} size={14} color="var(--warn)">{t('A bit too much daily', 'Slow burn')}</Caption>
          <Caption x={440} y={302} size={12} color="var(--muted)">{t('gone before month end', 'gone in days')}</Caption>
          <Badge x={240} y={240} n={4} />

          <text x="680" y="215" textAnchor="middle" fontSize="60">🔔</text>
          <Caption x={680} y={265}>{t('Phone warns', 'Burn-rate alert')}</Caption>
          <Badge x={722} y={160} n={5} />
          <Arrow d="M545 130 Q 610 130 645 180" color="var(--danger)" />
          <Arrow d="M545 318 Q 650 326 678 278" color="var(--warn)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function CarDashboardIllustration() {
  return (
    <IllustrationFrame
      label="A car's sensors feed dashboard gauges and a warning light, while a service diary records each repair."
      caption="A car (1) has sensors (2) that feed the dashboard gauges (3). A warning light (5) tells you to look. The service diary (4) records what happened in detail, so it tells you why."
    >
      {(t) => (
        <>
          <path d="M45 260 q10 -50 55 -55 q25 -40 85 -40 q55 0 75 40 q45 5 50 55 v25 h-265 z" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <circle cx="110" cy="290" r="24" fill="var(--text)" />
          <circle cx="250" cy="290" r="24" fill="var(--text)" />
          <Caption x={175} y={348}>{t('The car', 'Service')}</Caption>
          <Badge x={50} y={205} n={1} />
          {[135, 185, 232].map((x) => (
            <circle key={x} cx={x} cy={235} r="8" fill="var(--warn)" stroke="var(--surface)" strokeWidth="2" />
          ))}
          <Caption x={175} y={145} size={13}>{t('Sensors', 'Collector')}</Caption>
          <Badge x={232} y={210} n={2} />

          <Arrow d="M300 210 Q 350 130 400 120" />
          <Card x={410} y={50} w={220} h={130} />
          {[460, 580].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 40} 140 a40 40 0 0 1 80 0`} fill="none" stroke="var(--accent-strong)" strokeWidth="7" />
              <path d={i === 0 ? `M${x} 140 l-18 -24` : `M${x} 140 l22 -20`} stroke="var(--text)" strokeWidth="3" />
              <Caption x={x} y={165} size={12}>{i === 0 ? 'km/h' : t('fuel', 'errors')}</Caption>
            </g>
          ))}
          <Caption x={520} y={208}>{t('Dashboard gauges', 'Metrics')}</Caption>
          <Badge x={410} y={50} n={3} />

          <circle cx="710" cy="100" r="34" fill="var(--warn)" />
          <text x="710" y="113" textAnchor="middle" fontSize="36" fontWeight="700" fill="#1c1530">!</text>
          <Caption x={710} y={162} size={13}>{t('Warning light', 'Alert')}</Caption>
          <Badge x={744} y={66} n={5} />
          <Arrow d="M635 100 H668" color="var(--warn)" />

          <Arrow d="M300 260 Q 360 340 420 340" color="var(--accent)" />
          <rect x="430" y="260" width="200" height="140" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          {['09:12 oil changed', '11:40 sensor fault', '11:41 part replaced'].map((line, i) => (
            <text key={line} x="448" y={295 + i * 34} fontSize="14" fill="var(--text)">{line}</text>
          ))}
          <Caption x={530} y={430}>{t('Service diary', 'Logs')}</Caption>
          <Badge x={430} y={260} n={4} />
        </>
      )}
    </IllustrationFrame>
  );
}
