import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for B-trees, LSM trees and Bloom filters. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

/** A tabbed folder holding up to four forms. */
const Folder = ({ x, y, forms, color = 'var(--primary)' }: { x: number; y: number; forms: string[]; color?: string }) => (
  <g>
    <path d={`M${x} ${y} h36 l8 12 h66 v58 h-110 z`} fill="var(--surface)" stroke={color} strokeWidth="2.5" />
    {[0, 1, 2, 3].map((i) => (
      <g key={i}>
        <rect x={x + 6 + i * 26} y={y + 22} width="22" height="34" rx="3" fill={forms[i] ? 'var(--primary-soft)' : 'none'} stroke={forms[i] ? color : 'var(--border)'} strokeDasharray={forms[i] ? undefined : '3 3'} />
        <text x={x + 17 + i * 26} y={y + 44} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--text)">{forms[i] ?? ''}</text>
      </g>
    ))}
  </g>
);

export function FilingCabinetIllustration() {
  return (
    <IllustrationFrame
      label="A clerk follows drawer labels to one folder. A full folder is split in two, and new forms in order start a fresh folder at the back."
      caption="A clerk looks up a form (1) by reading the drawer labels (2) and opening one folder (3). A full folder is split into two half-full ones (4). Forms arriving in order just start a new folder at the back (5)."
    >
      {(t) => (
        <>
          <Person x={70} y={130} color="#6d28d9" scale={1.7} />
          <Caption x={75} y={215} size={13}>{t('Looking up a form', 'A query')}</Caption>
          <Badge x={32} y={85} n={1} />

          <Card x={260} y={60} w={280} h={56} />
          {['A–F', 'G–M', 'N–Z'].map((label, i) => (
            <text key={label} x={310 + i * 90} y={95} textAnchor="middle" fontSize="16" fontWeight="700" fill="var(--primary)">{label}</text>
          ))}
          <Caption x={400} y={45}>{t('Drawer labels', 'Internal pages')}</Caption>
          <Badge x={260} y={60} n={2} />
          <Arrow d="M110 120 Q 170 80 252 85" />

          <Folder x={180} y={170} forms={['Ali', 'Ben', 'Dev']} />
          <Folder x={345} y={170} forms={['Gia', 'Ian', 'Jo', 'Mia']} color="var(--warn)" />
          <Folder x={510} y={170} forms={['Pia', 'Raj']} />
          <Arrow d="M310 116 L245 164" />
          <Arrow d="M400 116 V164" />
          <Arrow d="M490 116 L555 164" />
          <Caption x={235} y={265} size={13}>{t('A folder', 'Leaf page')}</Caption>
          <Badge x={180} y={170} n={3} />

          <Folder x={290} y={330} forms={['Gia', 'Ian']} color="var(--warn)" />
          <Folder x={420} y={330} forms={['Jo', 'Mia']} color="var(--warn)" />
          <Arrow d="M380 248 L345 322" color="var(--warn)" />
          <Arrow d="M420 248 L470 322" color="var(--warn)" />
          <Caption x={410} y={430} color="var(--warn)">{t('Split in two', 'Page split')}</Caption>
          <Badge x={290} y={330} n={4} />

          <Folder x={660} y={300} forms={['Zoe']} color="var(--accent-strong)" />
          <Arrow d="M600 250 Q 660 250 690 292" color="var(--accent)" dashed />
          <Caption x={715} y={400} size={13} color="var(--accent-strong)">{t('New folder at back', 'Append split')}</Caption>
          <Badge x={660} y={300} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

const Envelope = ({ x, y, label }: { x: number; y: number; label: string }) => (
  <g>
    <rect x={x} y={y} width="100" height="62" rx="4" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.5" />
    <path d={`M${x} ${y} l50 34 l50 -34`} fill="none" stroke="var(--primary)" strokeWidth="2" />
    <text x={x + 50} y={y + 52} textAnchor="middle" fontSize="12" fill="var(--text)">{label}</text>
  </g>
);

export function ReceiptTrayIllustration() {
  return (
    <IllustrationFrame
      label="Receipts drop into a tray, are sorted into dated envelopes, and envelopes are later merged into one binder."
      caption="Each new receipt (1) goes into the tray (2). A full tray is sorted into an envelope (3). Every weekend envelopes are merged into one binder (4). A sticky note on each envelope (5) says who is inside, so most stay closed."
    >
      {(t) => (
        <>
          <rect x="55" y="90" width="50" height="66" rx="3" fill="#fff" stroke="var(--primary)" strokeWidth="2" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M65 ${108 + i * 14} h30`} stroke="var(--muted)" strokeWidth="2.5" />
          ))}
          <Caption x={80} y={182}>{t('New receipt', 'A write')}</Caption>
          <Badge x={52} y={90} n={1} />
          <Arrow d="M112 130 H172" />

          <path d="M180 120 h130 l-14 52 h-102 z" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={205 + i * 26} y={106 + i * 5} width="30" height="38" rx="2" fill="#fff" stroke="var(--accent-strong)" transform={`rotate(${(i - 1) * 9} ${220 + i * 26} 125)`} />
          ))}
          <Caption x={245} y={198}>{t('The tray', 'Memtable')}</Caption>
          <Badge x={180} y={118} n={2} />
          <Arrow d="M315 140 H385" />

          <Envelope x={395} y={60} label="Mon" />
          <Envelope x={395} y={135} label="Tue" />
          <Envelope x={395} y={210} label="Wed" />
          <Caption x={445} y={300}>{t('Sorted envelopes', 'SSTables')}</Caption>
          <Badge x={395} y={60} n={3} />

          <rect x="500" y="52" width="86" height="42" rx="3" fill="#fde68a" stroke="#f59e0b" transform="rotate(4 543 73)" />
          <text x="543" y="78" textAnchor="middle" fontSize="12" fill="#1c1530">Asha, Ravi</text>
          <Caption x={570} y={120} size={13} color="var(--warn)">{t('Sticky note', 'Bloom filter')}</Caption>
          <Badge x={590} y={52} n={5} />

          <rect x="600" y="180" width="130" height="150" rx="8" fill="var(--accent-strong)" />
          <rect x="618" y="190" width="102" height="130" rx="4" fill="#fff" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M630 ${212 + i * 22} H708`} stroke="#86efac" strokeWidth="3" />
          ))}
          <Arrow d="M500 170 Q 560 190 592 225" color="var(--accent)" />
          <Arrow d="M500 245 Q 550 270 592 270" color="var(--accent)" />
          <Caption x={665} y={358}>{t('One merged binder', 'Compaction')}</Caption>
          <Badge x={730} y={180} n={4} />
        </>
      )}
    </IllustrationFrame>
  );
}

const TICKED = [1, 4, 6, 9, 12, 14];

export function BouncerCardIllustration() {
  return (
    <IllustrationFrame
      label="A bouncer checks three boxes on a card for each visitor. An empty box means not invited; all ticked means check the full list."
      caption="A visitor gives a name (1) and the bouncer checks three boxes on the card (2). Any empty box means certainly not invited (3). All ticked means check the full list (4), where a stranger may still be turned away (5)."
    >
      {(t) => (
        <>
          <Person x={70} y={150} color="#0ea5e9" scale={1.7} />
          <Card x={30} y={60} w={90} h={36} color="var(--primary)" fill="var(--surface)" />
          <Caption x={75} y={83} size={13}>“Meera”</Caption>
          <Caption x={75} y={235} size={13}>{t('Visitor’s name', 'Lookup key')}</Caption>
          <Badge x={28} y={130} n={1} />

          <Person x={200} y={150} color="#1c1530" scale={1.8} />
          <Caption x={205} y={235} size={13}>Bouncer</Caption>
          <Arrow d="M110 165 H165" />

          <Card x={270} y={60} w={272} h={160} />
          {Array.from({ length: 16 }, (_, i) => {
            const x = 284 + (i % 8) * 32;
            const y = 90 + Math.floor(i / 8) * 46;
            const on = TICKED.includes(i);
            return (
              <g key={i}>
                <rect x={x} y={y} width="24" height="24" rx="4" fill={on ? 'var(--primary)' : 'var(--surface)'} stroke="var(--primary)" />
                {on && <text x={x + 12} y={y + 17} textAnchor="middle" fontSize="13" fill="#fff">✓</text>}
              </g>
            );
          })}
          <Caption x={406} y={245}>{t('Card of boxes', 'Bit array')}</Caption>
          <Badge x={270} y={60} n={2} />

          <Card x={300} y={320} w={210} h={58} color="var(--accent-strong)" fill="var(--accent-soft)" />
          <Caption x={405} y={346} size={13}>{t('An empty box', 'A zero bit')}</Caption>
          <Caption x={405} y={366} size={13} color="var(--accent-strong)">{t('Definitely not invited', 'Definitely absent')}</Caption>
          <Arrow d="M406 255 V312" color="var(--accent)" />
          <Badge x={300} y={320} n={3} />

          <Card x={600} y={90} w={160} h={130} />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M620 ${118 + i * 24} H740`} stroke="var(--muted)" strokeWidth="3" />
          ))}
          <Arrow d="M548 140 H592" color="var(--warn)" />
          <Caption x={680} y={245} size={13}>{t('Check the full list', 'Read the data')}</Caption>
          <Badge x={600} y={90} n={4} />

          <Card x={580} y={320} w={190} h={58} color="var(--danger)" fill="var(--surface)" />
          <Caption x={675} y={346} size={13}>{t('All ticked, not listed', 'Maybe, but absent')}</Caption>
          <Caption x={675} y={366} size={13} color="var(--danger)">{t('A wasted check', 'False positive')}</Caption>
          <Arrow d="M680 260 V312" color="var(--danger)" dashed />
          <Badge x={580} y={320} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
