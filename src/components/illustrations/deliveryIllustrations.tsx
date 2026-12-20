import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for CDNs, DNS, head-of-line blocking and TCP. Numbers match each mapping table. */

export function NewsStandIllustration() {
  return (
    <IllustrationFrame
      label="A printing press supplies neighbourhood newspaper stands, and a reader buys from the nearest one."
      caption="A reader (1) buys from the nearby stand (2), which keeps copies (3). The printing press (4) only supplies stands. A special edition makes the publisher tell every stand to swap copies (5)."
    >
      {(t) => (
        <>
          <Person x={75} y={250} color="#0ea5e9" scale={2} />
          <Caption x={75} y={340}>{t('Reader', 'User')}</Caption>
          <Badge x={42} y={200} n={1} />

          <path d="M205 190 h160 l-18 -40 h-124 z" fill="var(--accent)" />
          <rect x="215" y="190" width="140" height="110" rx="6" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={232 + i * 38} y={215} width="30" height="42" rx="3" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2" />
          ))}
          <Caption x={285} y={332}>{t('Nearby stand', 'CDN edge')}</Caption>
          <Badge x={207} y={150} n={2} />
          <Caption x={285} y={285} size={13}>{t('Copies on the shelf', 'Cached response')}</Caption>
          <Badge x={360} y={232} n={3} />
          <Arrow d="M120 250 H200" />

          <rect x="590" y="170" width="150" height="130" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <path d="M610 170 v-40 h22 v40 M660 170 v-28 h22 v28" fill="none" stroke="var(--primary)" strokeWidth="3" />
          <text x="665" y="255" textAnchor="middle" fontSize="44">🗞️</text>
          <Caption x={665} y={332}>{t('Printing press', 'Origin server')}</Caption>
          <Badge x={590} y={170} n={4} />
          <Arrow d="M580 270 H410" color="var(--accent)" />
          <Caption x={490} y={295} size={13} color="var(--accent-strong)">{t('bundles, once', 'on a miss only')}</Caption>

          <Arrow d="M650 120 Q 500 20 335 135" color="var(--warn)" dashed />
          <Caption x={495} y={55} size={14} color="var(--warn)">{t('“Swap editions!”', 'Purge')}</Caption>
          <Badge x={575} y={55} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function MovedRestaurantIllustration() {
  return (
    <IllustrationFrame
      label="A diner reads an old printed directory while the directory office already lists the restaurant's new address."
      caption="A diner (1) uses the printed copy kept at home (2). The directory office (3) already knows the restaurant has moved (4). The diner finds out when the next edition arrives (5)."
    >
      {(t) => (
        <>
          <Person x={75} y={210} color="#ec4899" scale={2} />
          <Caption x={75} y={300}>{t('Diner', 'Client')}</Caption>
          <Badge x={42} y={160} n={1} />

          <rect x="175" y="150" width="140" height="130" rx="8" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="3" />
          <Caption x={245} y={190} size={13}>{t('Old number', 'Old IP address')}</Caption>
          <Caption x={245} y={225} size={18} color="var(--warn)">555-0101</Caption>
          <Caption x={245} y={310}>{t('Printed copy', 'Resolver cache')}</Caption>
          <Badge x={175} y={150} n={2} />
          <Arrow d="M118 215 H168" />

          <rect x="420" y="60" width="160" height="120" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <Caption x={500} y={100} size={13}>{t('New number', 'New IP address')}</Caption>
          <Caption x={500} y={135} size={18} color="var(--accent-strong)">555-0199</Caption>
          <Caption x={500} y={208}>{t('Directory office', 'Authoritative DNS')}</Caption>
          <Badge x={420} y={60} n={3} />

          <path d="M645 140 l55 -45 l55 45 v70 h-110 z" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="3" />
          <text x="700" y="188" textAnchor="middle" fontSize="34">🍜</text>
          <Caption x={700} y={240}>{t('Moved here', 'Healthy region')}</Caption>
          <Badge x={645} y={100} n={4} />
          <Arrow d="M585 120 H635" color="var(--accent)" />

          <rect x="330" y="340" width="200" height="60" rx="30" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray="7 6" />
          <Caption x={430} y={376}>{t('Next edition', 'TTL expires')}</Caption>
          <Badge x={330} y={340} n={5} />
          <Arrow d="M415 210 Q 385 260 325 265" color="var(--primary)" dashed />
          <Arrow d="M340 370 Q 260 370 250 325" />
        </>
      )}
    </IllustrationFrame>
  );
}

const Car = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="0" y="8" width="62" height="22" rx="7" fill={color} />
    <path d="M14 8 q4 -12 18 -12 q14 0 18 12 z" fill={color} />
    <circle cx="15" cy="30" r="7" fill="var(--text)" />
    <circle cx="47" cy="30" r="7" fill="var(--text)" />
  </g>
);

export function SingleLaneIllustration() {
  return (
    <IllustrationFrame
      label="Cars queue behind a flat tyre in one lane, while cars in separate lanes drive past."
      caption="Cars (1) share one lane (2). One gets a flat tyre (3) and everyone behind waits (4), wherever they were going. With separate lanes (5), only the broken car's lane stops."
    >
      {(t) => (
        <>
          <rect x="40" y="75" width="720" height="70" rx="8" fill="var(--surface-2)" stroke="var(--border)" />
          {[90, 185, 280, 375].map((x) => (
            <Car key={x} x={x} y={90} color="#8b5cf6" />
          ))}
          <Car x={490} y={90} color="var(--danger)" />
          <text x="585" y="122" fontSize="30">⚠️</text>
          <Caption x={135} y={55}>{t('Cars', 'Requests')}</Caption>
          <Badge x={80} y={75} n={1} />
          <Caption x={700} y={55}>{t('One lane', 'One TCP connection')}</Caption>
          <Badge x={760} y={75} n={2} />
          <Caption x={521} y={168} size={13} color="var(--danger)">{t('Flat tyre', 'Lost packet')}</Caption>
          <Badge x={560} y={75} n={3} />
          <Caption x={265} y={168} size={13} color="var(--danger)">{t('All stuck behind', 'Head-of-line blocking')}</Caption>
          <Badge x={385} y={155} n={4} />

          {[230, 295, 360].map((y, i) => (
            <g key={y}>
              <rect x="40" y={y} width="720" height="52" rx="8" fill="var(--surface-2)" stroke="var(--border)" />
              {i === 1 ? (
                <>
                  <Car x={490} y={y + 8} color="var(--danger)" />
                  <text x="585" y={y + 37} fontSize="26">⚠️</text>
                </>
              ) : (
                <>
                  <Car x={i === 0 ? 560 : 640} y={y + 8} color="var(--accent-strong)" />
                  <Arrow d={`M${i === 0 ? 450 : 530} ${y + 27} h90`} color="var(--accent)" />
                </>
              )}
            </g>
          ))}
          <Caption x={220} y={325}>{t('Separate lanes', 'Independent QUIC streams')}</Caption>
          <Badge x={40} y={230} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function NumberedPagesIllustration() {
  return (
    <IllustrationFrame
      label="A book is posted page by page in numbered envelopes, one is lost, and it is posted again."
      caption="A book (1) is posted one page per envelope (2), each numbered (3). Page 3 goes missing. The reader writes back “got up to page 2” (4), so page 3 is posted again (5)."
    >
      {(t) => (
        <>
          <rect x="45" y="120" width="85" height="110" rx="6" fill="var(--primary)" />
          <path d="M60 120 V230" stroke="#fff" strokeWidth="3" opacity="0.6" />
          <Caption x={88} y={260}>{t('The book', 'Data')}</Caption>
          <Badge x={45} y={120} n={1} />

          {[1, 2, 3, 4].map((page, i) => {
            const x = 195 + i * 100;
            const lost = page === 3;
            return (
              <g key={page}>
                <rect x={x} y="140" width="70" height="50" rx="5" fill="var(--surface-2)" stroke={lost ? 'var(--danger)' : 'var(--primary)'} strokeWidth="2.5" strokeDasharray={lost ? '6 5' : undefined} />
                <path d={`M${x} 140 l35 24 l35 -24`} fill="none" stroke={lost ? 'var(--danger)' : 'var(--primary)'} strokeWidth="2" />
                <Caption x={x + 35} y={184} size={13} color={lost ? 'var(--danger)' : 'var(--text)'}>{page}</Caption>
              </g>
            );
          })}
          <Caption x={330} y={105}>{t('Envelopes', 'Segments')}</Caption>
          <Badge x={195} y={140} n={2} />
          <Caption x={430} y={222} size={13} color="var(--danger)">{t('page 3 lost', 'segment lost')}</Caption>
          <Caption x={330} y={245} size={13}>{t('Page numbers', 'Sequence numbers')}</Caption>
          <Badge x={265} y={190} n={3} />
          <Arrow d="M138 165 H188" />

          <Person x={700} y={180} color="#14b8a6" scale={2} />
          <Caption x={700} y={270}>{t('Reader', 'Receiver')}</Caption>
          <Arrow d="M575 165 H662" color="var(--accent)" />

          <rect x="390" y="300" width="230" height="54" rx="27" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={505} y={333} size={13} color="var(--accent-strong)">{t('“Got up to page 2”', 'ACK: send 3 next')}</Caption>
          <Badge x={390} y={300} n={4} />
          <Arrow d="M700 285 Q 700 325 628 327" color="var(--accent)" />

          <Arrow d="M385 345 Q 250 420 120 275" color="var(--warn)" dashed />
          <Caption x={240} y={415} size={14} color="var(--warn)">{t('Post page 3 again', 'Retransmit')}</Caption>
          <Badge x={150} y={410} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
