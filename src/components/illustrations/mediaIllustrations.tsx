import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for the file storage, video streaming and search walkthroughs. Numbers match each mapping table. */

const Carton = ({ x, y, label, faded }: { x: number; y: number; label: string; faded?: boolean }) => (
  <g opacity={faded ? 0.45 : 1}>
    <rect x={x} y={y} width="58" height="48" rx="5" fill="#d9a066" stroke="#8a5a2b" strokeWidth="2" strokeDasharray={faded ? '6 4' : undefined} />
    <path d={`M${x} ${y + 14} h58`} stroke="#8a5a2b" strokeWidth="2" />
    <text x={x + 29} y={y + 38} textAnchor="middle" fontSize="15" fontWeight="700" fill="#1c1530">{label}</text>
  </g>
);

export function MovingBoxesIllustration() {
  return (
    <IllustrationFrame
      label="A household is packed into numbered boxes, listed on an inventory, and stored in a warehouse, with duplicates left out."
      caption="A household (1) is packed into numbered boxes (2). An inventory list (3) says what is where. The boxes go to a warehouse (4). Something already stored there is not packed again (5)."
    >
      {(t) => (
        <>
          <text x="85" y="215" textAnchor="middle" fontSize="80">🛋️</text>
          <Caption x={85} y={255}>{t('Household', 'Large file')}</Caption>
          <Badge x={40} y={145} n={1} />
          <Arrow d="M140 190 H205" />

          <Carton x={215} y={130} label="1" />
          <Carton x={285} y={130} label="2" />
          <Carton x={215} y={192} label="3" />
          <Carton x={285} y={192} label="4" />
          <Caption x={280} y={265}>{t('Numbered boxes', 'Chunks')}</Caption>
          <Badge x={215} y={130} n={2} />

          <rect x="420" y="40" width="160" height="110" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          {['1 · books', '2 · plates', '3 · lamps'].map((line, i) => (
            <text key={line} x="440" y={70 + i * 28} fontSize="14" fill="var(--text)">{line}</text>
          ))}
          <Caption x={500} y={175}>{t('Inventory list', 'Metadata')}</Caption>
          <Badge x={420} y={40} n={3} />
          <Arrow d="M300 122 Q 330 80 412 85" dashed />

          <path d="M560 250 l105 -50 l105 50 v130 h-210 z" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="3" />
          <Carton x={600} y={315} label="1" />
          <Carton x={668} y={315} label="2" />
          <Caption x={665} y={410}>{t('Warehouse', 'Object storage')}</Caption>
          <Badge x={560} y={250} n={4} />
          <Arrow d="M355 205 Q 460 250 552 300" color="var(--accent)" />

          <Carton x={225} y={340} label="1" faded />
          <Caption x={254} y={418} size={13} color="var(--warn)">{t('Already stored: skip', 'Same hash: not resent')}</Caption>
          <Badge x={225} y={340} n={5} />
          <Arrow d="M295 364 H550" color="var(--warn)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function SerialStoryIllustration() {
  return (
    <IllustrationFrame
      label="A manuscript is printed in large and small editions, cut into instalments, stocked at local stalls and picked up by readers."
      caption="A manuscript (1) is printed in several sizes (2) and cut into short instalments (3). Local stalls (4) keep them. Each reader takes the size they can carry, one instalment at a time (5)."
    >
      {(t) => (
        <>
          <rect x="40" y="150" width="90" height="115" rx="5" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <path d="M55 175 h60 M55 192 h60 M55 209 h60 M55 226 h38" stroke="var(--muted)" strokeWidth="4" />
          <Caption x={85} y={295}>{t('Manuscript', 'Uploaded video')}</Caption>
          <Badge x={40} y={150} n={1} />

          {[
            { y: 70, w: 44, name: 'Large print', system: '1080p' },
            { y: 185, w: 36, name: 'Medium print', system: '720p' },
            { y: 300, w: 28, name: 'Small print', system: '480p' },
          ].map((edition) => (
            <g key={edition.name}>
              <Arrow d={`M140 208 Q 175 ${edition.y + 30} 220 ${edition.y + 30}`} />
              {[0, 1, 2].map((i) => (
                <rect key={i} x={230 + i * (edition.w + 10)} y={edition.y + 8} width={edition.w} height="44" rx="4" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2" />
              ))}
              <Caption x={305} y={edition.y + 75} size={13}>{t(edition.name, edition.system)}</Caption>
            </g>
          ))}
          <Badge x={150} y={95} n={2} />
          <Caption x={300} y={45} size={13} color="var(--primary)">{t('Instalments', 'Segments')}</Caption>
          <Badge x={392} y={70} n={3} />

          <path d="M480 200 h130 l-14 -34 h-102 z" fill="var(--accent)" />
          <rect x="490" y="200" width="110" height="80" rx="6" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="3" />
          <text x="545" y="252" textAnchor="middle" fontSize="32">📰</text>
          <Caption x={545} y={310}>{t('Local stall', 'CDN edge')}</Caption>
          <Badge x={480} y={166} n={4} />
          <Arrow d="M415 215 H482" color="var(--accent)" />

          <Person x={720} y={220} color="#14b8a6" scale={2.2} />
          <text x="668" y="195" fontSize="28">📱</text>
          <Caption x={720} y={320}>{t('Reader picks a size', 'Adaptive player')}</Caption>
          <Badge x={760} y={175} n={5} />
          <Arrow d="M612 240 H678" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function BookIndexIllustration() {
  return (
    <IllustrationFrame
      label="Someone builds an index from books, and a reader uses it to jump to the right pages."
      caption="Books (1) are read once by someone making the index (2). The index (3) lists each word with its pages. A reader's question (4) is looked up there, and the best pages come first (5)."
    >
      {(t) => (
        <>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={40 + i * 8} y={90 + i * 34} width="90" height="28" rx="4" fill={['#8b5cf6', '#0ea5e9', '#f97316'][i]} />
          ))}
          <Caption x={95} y={225}>{t('Books', 'Documents')}</Caption>
          <Badge x={40} y={90} n={1} />

          <Person x={235} y={130} color="#6d28d9" scale={1.9} />
          <Caption x={235} y={215} size={13}>{t('Index maker', 'Indexer')}</Caption>
          <Badge x={268} y={85} n={2} />
          <Arrow d="M155 135 H198" />

          <rect x="330" y="60" width="230" height="160" rx="10" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          {['cache → 12, 48', 'queue → 7, 90', 'shard → 48, 61', 'token → 33'].map((line, i) => (
            <text key={line} x="355" y={95 + i * 32} fontSize="16" fill="var(--text)">{line}</text>
          ))}
          <Caption x={445} y={248}>{t('Back-of-book index', 'Inverted index')}</Caption>
          <Badge x={330} y={60} n={3} />
          <Arrow d="M272 135 H322" />

          <Person x={95} y={350} color="#ec4899" scale={1.9} />
          <rect x="160" y="300" width="160" height="52" rx="16" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={240} y={332} size={14} color="var(--accent-strong)">“shard cache?”</Caption>
          <Caption x={95} y={430}>{t('Reader', 'Query')}</Caption>
          <Badge x={160} y={300} n={4} />
          <Arrow d="M325 320 Q 400 320 420 260" color="var(--accent)" />

          <rect x="600" y="260" width="160" height="140" rx="10" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="3" />
          {['★ page 48', 'page 12', 'page 61'].map((line, i) => (
            <Caption key={line} x={680} y={298 + i * 36} size={16} color={i === 0 ? 'var(--warn)' : 'var(--text)'}>{line}</Caption>
          ))}
          <Caption x={680} y={430}>{t('Best pages first', 'Ranked results')}</Caption>
          <Badge x={600} y={260} n={5} />
          <Arrow d="M565 140 Q 650 150 680 250" color="var(--warn)" />
        </>
      )}
    </IllustrationFrame>
  );
}
