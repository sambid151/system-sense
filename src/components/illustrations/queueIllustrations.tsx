import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

const Box = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)' }: { x: number; y: number; w: number; h: number; color?: string; fill?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={color} strokeWidth="2.5" />
);

export function OrderRailIllustration() {
  return (
    <IllustrationFrame
      label="A waiter clips order tickets onto a rail above a kitchen while cooks take them one at a time."
      caption="Waiters (1) clip tickets to the rail (2) and walk away. Cooks (3) take tickets at their own pace. A lunch rush (4) makes the rail longer, and a full rail (5) means no more orders."
    >
      {(t) => (
        <>
          <Person x={90} y={250} color="#7c3aed" scale={1.7} />
          <Caption x={90} y={330}>{t('Waiter', 'Producer')}</Caption>
          <Badge x={55} y={190} n={1} />
          <path d="M210 170 H560" stroke="var(--text)" strokeWidth="6" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i}>
              <rect x={225 + i * 55} y={176} width="42" height="58" rx="3" fill="#fff" stroke="var(--primary)" />
              <text x={246 + i * 55} y={212} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1c1530">#{41 + i}</text>
            </g>
          ))}
          <Caption x={385} y={265}>{t('Order rail', 'Queue')}</Caption>
          <Badge x={575} y={160} n={2} />
          {[0, 1].map((i) => (
            <g key={i}>
              <Person x={660 + i * 75} y={230} color="#10b981" scale={1.5} />
              <rect x={645 + i * 75} y={185} width="30" height="16" rx="6" fill="#fff" stroke="var(--muted)" />
            </g>
          ))}
          <Caption x={697} y={320}>{t('Cooks', 'Consumers')}</Caption>
          <Badge x={770} y={180} n={3} />
          <Arrow d="M125 230 C 160 190, 170 180, 205 176" />
          <Arrow d="M520 240 C 580 270, 590 250, 630 238" color="var(--accent)" />
          <text x="150" y="80" fontSize="34">🔥</text>
          {[0, 1, 2].map((i) => (
            <Person key={i} x={200 + i * 30} y={80} color="#f59e0b" scale={0.8} />
          ))}
          <Caption x={230} y={130} color="var(--warn)">{t('Lunch rush', 'Traffic burst')}</Caption>
          <Badge x={300} y={60} n={4} />
          <rect x={470} y={60} width="150" height="48" rx="8" fill="var(--surface-2)" stroke="var(--danger)" strokeWidth="2.5" />
          <Caption x={545} y={90} color="var(--danger)" size={14}>{t('No more orders!', 'Reject / block')}</Caption>
          <Badge x={622} y={62} n={5} />
          <Arrow d="M520 165 C 525 140, 540 125, 545 112" color="var(--danger)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function CourierIllustration() {
  return (
    <IllustrationFrame
      label="A sender couriers a parcel to a client, who signs a receipt. A duplicate parcel with the same reference number is ignored."
      caption="The sender (1) couriers a parcel with a reference number (2) to the client (3). The signed receipt (4) can get lost, so the sender resends, and the client ignores the repeat (5)."
    >
      {(t) => (
        <>
          <Person x={80} y={220} color="#7c3aed" scale={1.7} />
          <Caption x={80} y={300}>{t('Sender', 'Producer')}</Caption>
          <Badge x={45} y={160} n={1} />
          <Box x={270} y={150} w={130} h={90} color="#b45309" fill="#f6dfae" />
          <path d="M335 150 V240 M270 195 H400" stroke="#b45309" strokeWidth="4" />
          <rect x={300} y={212} width="70" height="20" fill="#fff" />
          <text x={335} y={227} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1c1530">#101</text>
          <Caption x={335} y={270}>{t('Parcel with ref #101', 'Message with ID')}</Caption>
          <Badge x={412} y={146} n={2} />
          <Box x={590} y={130} w={170} h={140} />
          <Person x={630} y={215} color="#10b981" />
          <text x={705} y={175} textAnchor="middle" fontSize="13" fill="var(--text)">#101 ✓</text>
          <text x={705} y={200} textAnchor="middle" fontSize="13" fill="var(--muted)">#101 seen</text>
          <Caption x={675} y={296}>{t('Client', 'Consumer')}</Caption>
          <Badge x={763} y={128} n={3} />
          <Arrow d="M115 210 C 170 190, 210 190, 262 192" />
          <Arrow d="M408 192 C 470 190, 520 190, 582 192" />
          <rect x={360} y={340} width="90" height="60" rx="4" fill="#fff" stroke="var(--warn)" strokeWidth="2.5" />
          <path d="M374 382 q10 -18 18 0 q10 14 20 -6 q8 -10 22 4" stroke="#1c1530" fill="none" strokeWidth="2" />
          <Caption x={405} y={425} color="var(--warn)">{t('Signed receipt (lost?)', 'Acknowledgement')}</Caption>
          <Badge x={455} y={338} n={4} />
          <Arrow d="M640 310 C 600 370, 520 370, 460 372" color="var(--warn)" dashed />
          <Arrow d="M355 372 C 250 380, 130 360, 92 318" color="var(--warn)" dashed />
          <Caption x={180} y={400} size={13} color="var(--warn)">{t('no receipt: send again', 'retry')}</Caption>
          <rect x={560} y={50} width="200" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <Caption x={660} y={77} size={13}>{t('Repeat: bin it', 'Deduplicate')}</Caption>
          <Badge x={762} y={50} n={5} />
          <Arrow d="M668 96 V 122" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function TokenCounterIllustration() {
  return (
    <IllustrationFrame
      label="Customers are sorted by account number to bank counters, each calling tokens in order. An extra teller has no counter."
      caption="Each account number (1) always goes to the same counter (2), where tokens (3) are called in order. One teller (4) serves each counter; an extra teller (5) has nothing to do."
    >
      {(t) => (
        <>
          <Person x={70} y={200} color="#7c3aed" scale={1.5} />
          <rect x={30} y={255} width="80" height="26" rx="6" fill="var(--primary-soft)" />
          <text x={70} y={273} textAnchor="middle" fontSize="12" fill="var(--text)">A/C 4417</text>
          <Caption x={70} y={305}>{t('Customer', 'Message key')}</Caption>
          <Badge x={40} y={150} n={1} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Box x={300} y={50 + i * 125} w={220} h={90} />
              <text x={312} y={72 + i * 125} fontSize="13" fontWeight="700" fill="var(--text)">{t(`Counter ${i + 1}`, `Partition ${i}`)}</text>
              {[1, 2, 3].map((k) => (
                <g key={k}>
                  <circle cx={300 + k * 55} cy={112 + i * 125} r="17" fill="var(--primary)" />
                  <text x={300 + k * 55} y={117 + i * 125} textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">{k}</text>
                </g>
              ))}
              <Arrow d={`M112 ${200} C 200 ${200}, 220 ${95 + i * 125}, 292 ${95 + i * 125}`} />
              <Person x={610} y={95 + i * 125} color="#10b981" />
              <Arrow d={`M524 ${95 + i * 125} H 588`} color="var(--accent)" />
            </g>
          ))}
          <Badge x={522} y={50} n={2} />
          <Badge x={506} y={112} n={3} />
          <Caption x={610} y={435}>{t('Tellers', 'Consumers')}</Caption>
          <Badge x={645} y={70} n={4} />
          <Person x={730} y={220} color="#9ca3af" scale={1.4} />
          <Caption x={730} y={290} size={13} color="var(--muted)">{t('Spare teller', 'Idle consumer')}</Caption>
          <Badge x={760} y={170} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
