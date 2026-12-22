import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for CAP, consistency, quorums and Raft. Numbers match each lesson's mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

/** A shop front with a striped awning. */
const Shop = ({ x, y }: { x: number; y: number }) => (
  <g>
    <rect x={x} y={y + 30} width="220" height="150" rx="6" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
    {[0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={`M${x - 8 + i * 47.2} ${y + 30} h47.2 v12 a23.6 16 0 0 1 -47.2 0 z`} fill={i % 2 ? 'var(--primary-soft)' : 'var(--primary)'} />
    ))}
    <rect x={x + 20} y={y + 128} width="180" height="14" rx="3" fill="var(--primary-strong)" />
  </g>
);

export function CapShopsIllustration() {
  return (
    <IllustrationFrame
      label="Two shop branches share one stock list, and the phone line between them is cut. One refuses the sale, the other sells anyway."
      caption="A customer (1) asks to buy the last item while the phone line is dead (2). One branch refuses until it can check (3). The other sells anyway (4). When the line is back, both lists must be reconciled (5)."
    >
      {(t) => (
        <>
          <Shop x={70} y={60} />
          <Shop x={510} y={60} />
          <Person x={140} y={150} color="#6d28d9" scale={1.4} />
          <Person x={660} y={150} color="#6d28d9" scale={1.4} />
          <Person x={38} y={235} color="#0ea5e9" scale={1.5} />
          <Person x={762} y={235} color="#ec4899" scale={1.5} />
          <Badge x={38} y={180} n={1} />
          <Caption x={52} y={300} size={13}>{t('Customer', 'Request')}</Caption>

          {/* The dead phone line between the branches. */}
          <path d="M290 150 H370" stroke="var(--text)" strokeWidth="5" />
          <path d="M430 150 H510" stroke="var(--text)" strokeWidth="5" />
          <path d="M370 150 l18 -20 M430 150 l-18 20" stroke="var(--danger)" strokeWidth="4" />
          <text x="400" y="162" textAnchor="middle" fontSize="34" fontWeight="700" fill="var(--danger-text)">✗</text>
          <Caption x={400} y={112} color="var(--danger)">{t('Line is dead', 'Network partition')}</Caption>
          <Badge x={400} y={84} n={2} />

          <Card x={185} y={122} w={90} h={46} color="var(--warn)" fill="var(--surface)" />
          <Caption x={230} y={150} size={13} color="var(--warn)">{t('“Sorry”', 'Error')}</Caption>
          <Caption x={180} y={270}>{t('Refuse the sale', 'Consistency (CP)')}</Caption>
          <Badge x={70} y={250} n={3} />

          <Card x={525} y={122} w={90} h={46} color="var(--accent)" fill="var(--surface)" />
          <Caption x={570} y={150} size={13} color="var(--accent-strong)">{t('“Sold!”', '200 OK')}</Caption>
          <Caption x={620} y={270}>{t('Sell anyway', 'Availability (AP)')}</Caption>
          <Badge x={730} y={250} n={4} />

          <Card x={290} y={330} w={220} h={90} color="var(--accent)" />
          <Caption x={400} y={364}>{t('Compare the lists', 'Reconcile')}</Caption>
          <Caption x={400} y={392} size={12} color="var(--muted)">{t('after the line returns', 'after healing')}</Caption>
          <Badge x={290} y={330} n={5} />
          <Arrow d="M180 285 Q 190 360 282 372" dashed />
          <Arrow d="M620 285 Q 610 360 518 372" dashed color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function NoticeBoardIllustration() {
  return (
    <IllustrationFrame
      label="On the left everyone reads one notice board; on the right news passes by word of mouth and some people have not heard it yet."
      caption="A new notice goes up (1). Everyone reading the one board sees the same thing (2). News passed by word of mouth (3) reaches people one at a time, so someone who asks (4) may not have heard yet (5)."
    >
      {(t) => (
        <>
          <path d="M400 30 V430" stroke="var(--border)" strokeWidth="3" strokeDasharray="8 8" />

          <rect x="110" y="60" width="180" height="130" rx="8" fill="#b98a5a" />
          <rect x="120" y="70" width="160" height="110" rx="4" fill="#e9d3b0" />
          <rect x="150" y="86" width="100" height="78" rx="3" fill="#fff" stroke="var(--primary)" strokeWidth="2" />
          <circle cx="200" cy="86" r="6" fill="var(--danger)" />
          <text x="200" y="120" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1c1530">NEW</text>
          <text x="200" y="142" textAnchor="middle" fontSize="12" fill="#1c1530">Friday holiday</text>
          <Badge x={110} y={60} n={1} />
          <Caption x={200} y={212}>{t('One board', 'Strong consistency')}</Caption>
          <Badge x={300} y={206} n={2} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Person x={110 + i * 90} y={300} color={['#10b981', '#0ea5e9', '#f97316'][i]} scale={1.5} />
              <text x={110 + i * 90} y={258} textAnchor="middle" fontSize="20" fill="var(--accent-strong)">✓</text>
            </g>
          ))}
          <Caption x={200} y={385} size={13} color="var(--accent-strong)">{t('Everyone agrees at once', 'Every read is current')}</Caption>

          <Caption x={600} y={70}>{t('Word of mouth', 'Eventual consistency')}</Caption>
          <Badge x={695} y={64} n={3} />
          <Person x={470} y={130} color="#7c3aed" scale={1.4} />
          <Person x={600} y={200} color="#10b981" scale={1.4} />
          <Person x={720} y={130} color="#94a3b8" scale={1.4} />
          <text x="470" y="95" textAnchor="middle" fontSize="20" fill="var(--accent-strong)">✓</text>
          <text x="600" y="165" textAnchor="middle" fontSize="20" fill="var(--accent-strong)">✓</text>
          <text x="720" y="95" textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--warn-text)">?</text>
          <Arrow d="M495 140 L570 185" />
          <Arrow d="M628 185 L692 145" dashed />
          <Person x={600} y={320} color="#0ea5e9" scale={1.4} />
          <Arrow d="M622 310 Q 700 270 718 185" color="var(--warn)" />
          <Caption x={545} y={385} size={13}>{t('Someone asks', 'Read')}</Caption>
          <Badge x={548} y={322} n={4} />
          <Caption x={720} y={220} size={13} color="var(--warn)">{t('Not heard yet', 'Stale window')}</Caption>
          <Badge x={770} y={130} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

const SIBLINGS = [110, 255, 400, 545, 690];

export function FamilyQuorumIllustration() {
  return (
    <IllustrationFrame
      label="Five siblings. Three have confirmed a changed plan, someone asks three of them, and the two groups share one sibling."
      caption="You change the family plan (1). It counts once three of five confirm it (2). Later someone asks (3) three siblings (4). The two groups always share at least one person (5), who knows the new plan."
    >
      {(t) => (
        <>
          <Person x={140} y={70} color="#7c3aed" scale={1.4} />
          <Caption x={200} y={66} size={13}>{t('“Dinner is at 8”', 'Write x = 8')}</Caption>
          <Badge x={104} y={46} n={1} />
          <Person x={660} y={70} color="#ec4899" scale={1.4} />
          <Caption x={590} y={66} size={13}>{t('“When is dinner?”', 'Read x')}</Caption>
          <Badge x={696} y={46} n={3} />

          <Card x={60} y={170} w={390} h={150} color="var(--accent)" fill="var(--accent-soft)" />
          <Card x={350} y={182} w={390} h={126} color="var(--primary)" fill="none" dashed />
          {SIBLINGS.map((x, i) => (
            <g key={x}>
              <Person x={x} y={240} color={i < 3 ? '#059669' : '#94a3b8'} scale={1.5} />
              <text x={x} y={302} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">{i < 3 ? t('knows: 8', 'x = 8') : t('thinks: 7', 'x = 7')}</text>
            </g>
          ))}
          <Arrow d="M165 95 L220 160" color="var(--accent)" />
          <Arrow d="M635 95 L580 170" />

          <Caption x={190} y={350} color="var(--accent-strong)">{t('Three confirm', 'Write quorum W = 3')}</Caption>
          <Badge x={60} y={170} n={2} />
          <Caption x={610} y={350} color="var(--primary)">{t('Three are asked', 'Read quorum R = 3')}</Caption>
          <Badge x={740} y={182} n={4} />
          <Arrow d="M400 385 V332" color="var(--warn)" />
          <Caption x={400} y={410} color="var(--warn)">{t('One sibling is in both groups', 'Overlap: R + W > N')}</Caption>
          <Badge x={400} y={172} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function ClassElectionIllustration() {
  return (
    <IllustrationFrame
      label="The class monitor is absent. One student stands first, classmates raise their hands, and a majority elects a new monitor."
      caption="The monitor stops coming (1). One student stands first and asks for votes (2). Each classmate votes once in that round (3). With more than half of the class (4), the student becomes monitor (5)."
    >
      {(t) => (
        <>
          <Card x={40} y={60} w={150} h={110} color="var(--danger)" dashed />
          <rect x="85" y="100" width="60" height="44" rx="6" fill="none" stroke="var(--muted)" strokeWidth="3" />
          <path d="M92 144 v14 M138 144 v14" stroke="var(--muted)" strokeWidth="3" />
          <Caption x={115} y={90} size={13} color="var(--danger)">{t('Empty chair', 'Leader is silent')}</Caption>
          <Badge x={40} y={60} n={1} />

          <Person x={115} y={275} color="#f59e0b" scale={1.9} />
          <path d="M132 265 L150 222" stroke="#f59e0b" strokeWidth="9" strokeLinecap="round" />
          <Caption x={115} y={350}>{t('First to stand', 'Candidate, term 2')}</Caption>
          <Badge x={60} y={235} n={2} />

          {[0, 1, 2, 3].map((i) => {
            const x = 290 + i * 80;
            const votes = i < 2;
            return (
              <g key={i}>
                <Person x={x} y={275} color={votes ? '#10b981' : '#94a3b8'} scale={1.6} />
                {votes ? <path d={`M${x + 15} ${266} L${x + 30} ${228}`} stroke="#10b981" strokeWidth="8" strokeLinecap="round" /> : <text x={x} y={228} textAnchor="middle" fontSize="18" fill="var(--muted)">…</text>}
              </g>
            );
          })}
          <Caption x={410} y={350}>{t('Classmates vote once', 'Followers vote')}</Caption>
          <Badge x={250} y={226} n={3} />

          <Card x={300} y={60} w={220} h={90} color="var(--accent)" fill="var(--accent-soft)" />
          <Caption x={410} y={96} size={26} color="var(--accent-strong)">3 of 5</Caption>
          <Caption x={410} y={128} size={13}>{t('More than half', 'Majority quorum')}</Caption>
          <Badge x={300} y={60} n={4} />
          <Arrow d="M140 215 Q 220 90 292 100" />
          <Arrow d="M528 105 H612" color="var(--accent)" />

          <path d="M648 172 l10 -30 l18 20 l18 -28 l18 28 l18 -20 l10 30 z" fill="var(--warn)" />
          <Person x={694} y={225} color="#f59e0b" scale={1.9} />
          <Caption x={694} y={310}>{t('New monitor', 'New leader')}</Caption>
          <Badge x={750} y={130} n={5} />
          <Caption x={400} y={420} size={13} color="var(--muted)">{t('The candidate’s own vote makes three.', 'The candidate votes for itself.')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}
