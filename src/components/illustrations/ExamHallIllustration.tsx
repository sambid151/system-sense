import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

const HALLS = [
  { y: 30, digits: '0–3', color: '#7c3aed' },
  { y: 180, digits: '4–6', color: '#10b981' },
  { y: 330, digits: '7–9', color: '#0ea5e9' },
];

export function ExamHallIllustration() {
  return (
    <IllustrationFrame
      label="Students are sent to three exam halls by a seating rule; a star student's many guests are split across all halls."
      caption="Each student (1) is seated in a hall (2) by a rule on the roll number (3). One star student with many guests would overflow one hall (4), so the guests are split across all halls (5)."
    >
      {(t) => (
        <>
          {[0, 1, 2].map((i) => (
            <Person key={i} x={60} y={110 + i * 70} color={['#7c3aed', '#10b981', '#0ea5e9'][i]} />
          ))}
          <Caption x={60} y={315}>{t('Students', 'Rows / requests')}</Caption>
          <Badge x={100} y={90} n={1} />

          <rect x="180" y="140" width="190" height="90" rx="10" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2.5" />
          <Caption x={275} y={176}>{t('Seating rule', 'Partition key')}</Caption>
          <text x="275" y="204" textAnchor="middle" fontSize="13" fill="var(--muted)">{t('by roll-number digit', 'hash(user_id)')}</text>
          <Badge x={372} y={140} n={3} />
          <Arrow d="M95 190 H 170" />

          {HALLS.map((h, i) => (
            <g key={h.digits}>
              <rect x="540" y={h.y} width="220" height="110" rx="10" fill="var(--surface-2)" stroke={h.color} strokeWidth="2.5" />
              {Array.from({ length: 12 }, (_, s) => (
                <rect key={s} x={556 + (s % 6) * 32} y={h.y + 40 + Math.floor(s / 6) * 28} width="20" height="18" rx="4" fill={s < 8 ? h.color : 'var(--border)'} opacity="0.8" />
              ))}
              <Caption x={650} y={h.y + 24} size={13}>{t(`Hall ${i + 1}: digits ${h.digits}`, `Shard ${i + 1}`)}</Caption>
              <Arrow d={`M378 185 C 450 185, 460 ${h.y + 55}, 530 ${h.y + 55}`} color="var(--primary)" />
            </g>
          ))}
          <Badge x={764} y={34} n={2} />

          <text x="255" y="360" textAnchor="middle" fontSize="34">🌟</text>
          {[0, 1, 2, 3, 4].map((i) => (
            <Person key={i} x={180 + i * 30} y={400} color="#f59e0b" scale={0.75} />
          ))}
          <Caption x={240} y={446} size={13}>{t('Star student + 40 guests', 'Hot key')}</Caption>
          <Badge x={300} y={345} n={4} />
          {HALLS.map((h) => (
            <Arrow key={h.y} d={`M335 395 C 430 395, 450 ${h.y + 90}, 532 ${h.y + 90}`} color="var(--warn)" dashed />
          ))}
          <Caption x={420} y={440} size={13} color="var(--warn)">{t('split the guests', 'salting')}</Caption>
          <Badge x={490} y={430} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
