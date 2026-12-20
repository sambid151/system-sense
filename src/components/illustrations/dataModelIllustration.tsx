import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** A clerk choosing between a ruled ledger and a box of folders. Numbers match the mapping table. */
export function LedgerFoldersIllustration() {
  return (
    <IllustrationFrame
      label="A clerk asks what questions will be asked, then chooses a ledger with fixed columns or a box of folders."
      caption="The clerk (1) first asks what will be looked up (2). A ledger (3) has fixed columns and entries that link to each other (5), good for totals across everyone. A box of folders (4) hands over one customer’s whole file at once."
    >
      {(t) => (
        <>
          <Person x={90} y={245} color="#6d28d9" scale={1.8} />
          <Caption x={90} y={330}>{t('Clerk', 'Application')}</Caption>
          <Badge x={52} y={190} n={1} />

          <rect x="150" y="100" width="150" height="66" rx="30" fill="var(--surface)" stroke="var(--warn)" strokeWidth="3" />
          <Caption x={225} y={128} size={13}>{t('“What will', 'Access')}</Caption>
          <Caption x={225} y={148} size={13}>{t('I ask it?”', 'patterns')}</Caption>
          <Badge x={300} y={100} n={2} />
          <Arrow d="M180 215 Q 270 190 362 130" />
          <Arrow d="M150 275 Q 280 330 362 330" color="var(--accent)" />

          <rect x="380" y="50" width="370" height="170" rx="10" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <rect x="380" y="50" width="370" height="34" rx="8" fill="var(--primary)" />
          {['ID', 'Customer', 'Amount', 'Date'].map((h, i) => (
            <text key={h} x={420 + i * 95} y="73" textAnchor="middle" fontSize="14" fontWeight="700" fill="#fff">{h}</text>
          ))}
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <path d={`M380 ${120 + r * 34} H750`} stroke="var(--border)" strokeWidth="2" />
              {[`${r + 1}`, ['Asha', 'Ravi', 'Asha'][r], ['250', '90', '40'][r], ['1 May', '2 May', '2 May'][r]].map((c, i) => (
                <text key={i} x={420 + i * 95} y={108 + r * 34} textAnchor="middle" fontSize="13" fill="var(--text)">{c}</text>
              ))}
            </g>
          ))}
          <Caption x={565} y={245}>{t('Ledger book', 'SQL tables')}</Caption>
          <Badge x={380} y={50} n={3} />
          <path d="M490 108 C 450 130 450 160 490 172" fill="none" stroke="var(--warn)" strokeWidth="3" />
          <Caption x={710} y={245} size={13} color="var(--warn)">{t('Linked entries', 'Joins')}</Caption>
          <Badge x={650} y={240} n={5} />

          <path d="M430 320 h250 l-20 90 h-210 z" fill="var(--accent-soft)" stroke="var(--accent-strong)" strokeWidth="3" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <path d={`M${455 + i * 72} 320 v-42 h24 l8 10 h30 v32 z`} fill="var(--surface)" stroke="var(--accent-strong)" strokeWidth="2.5" />
              <text x={486 + i * 72} y="308" textAnchor="middle" fontSize="12" fill="var(--text)">{['Asha', 'Ravi', 'Meera'][i]}</text>
            </g>
          ))}
          <Caption x={555} y={440}>{t('Box of folders', 'Document store')}</Caption>
          <Badge x={430} y={320} n={4} />
        </>
      )}
    </IllustrationFrame>
  );
}
