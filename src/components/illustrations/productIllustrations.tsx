import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for the URL shortener, news feed, chat and notification walkthroughs. Numbers match each mapping table. */

const Box = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)' }: { x: number; y: number; w: number; h: number; color?: string; fill?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx="10" fill={fill} stroke={color} strokeWidth="2.5" />
);

export function CloakroomIllustration() {
  return (
    <IllustrationFrame
      label="A guest hands a coat to an attendant, gets a numbered token, and the coat hangs on the hook with that number."
      caption="A guest hands over a bulky coat (1). The attendant (2) gives a small numbered token (3) and hangs the coat on that hook (4). Later the token brings the coat straight back (5)."
    >
      {(t) => (
        <>
          <Person x={80} y={220} color="#0ea5e9" scale={2.2} />
          <path d="M135 200 q18 -18 36 0 l14 70 h-64 z" fill="#f97316" />
          <Caption x={153} y={295} size={13}>{t('Bulky coat', 'Long URL')}</Caption>
          <Badge x={185} y={195} n={1} />

          <Person x={330} y={215} color="#6d28d9" scale={2.2} />
          <rect x="260" y="265" width="140" height="34" rx="6" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2.5" />
          <Caption x={330} y={325}>{t('Attendant', 'API server')}</Caption>
          <Badge x={285} y={170} n={2} />
          <Arrow d="M195 235 H262" />

          <Box x={175} y={65} w={130} h={55} color="var(--accent-strong)" />
          <Caption x={240} y={99} size={20} color="var(--accent-strong)">№ 4217</Caption>
          <Caption x={240} y={45} size={13}>{t('Numbered token', 'Short code')}</Caption>
          <Badge x={175} y={65} n={3} />
          <Arrow d="M315 172 Q 300 135 288 128" color="var(--accent)" />

          <path d="M480 100 H760" stroke="var(--muted)" strokeWidth="6" strokeLinecap="round" />
          {[4215, 4216, 4217, 4218].map((hook, i) => {
            const x = 505 + i * 75;
            const mine = hook === 4217;
            return (
              <g key={hook}>
                <path d={`M${x} 103 v18 q0 10 10 8`} fill="none" stroke="var(--muted)" strokeWidth="3" />
                {mine && <path d={`M${x - 20} 135 q20 -20 40 0 l14 75 h-68 z`} fill="#f97316" />}
                <Caption x={x} y={85} size={12} color={mine ? 'var(--primary)' : 'var(--muted)'}>{hook}</Caption>
              </g>
            );
          })}
          <Caption x={655} y={235}>{t('Its hook', 'Stored mapping')}</Caption>
          <Badge x={700} y={140} n={4} />
          <Arrow d="M405 235 Q 520 230 610 185" />

          <Arrow d="M640 265 Q 450 420 130 330" color="var(--accent)" dashed />
          <Caption x={440} y={405} color="var(--accent-strong)">{t('Token in, coat back at once', 'Code in, redirect out')}</Caption>
          <Badge x={590} y={340} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

const Mailbox = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 46 V18 Q0 0 30 0 Q60 0 60 18 V46 Z" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
    <path d="M10 22 H50" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
    <path d="M30 46 V70" stroke="var(--muted)" strokeWidth="5" />
  </g>
);

export function LetterboxIllustration() {
  return (
    <IllustrationFrame
      label="A friend's newsletter is copied into letterboxes, while a celebrity pins one notice on a board that fans check."
      caption="A friend writes a note (1) and a copy goes into each letterbox (2). Reading yours (3) is instant. A celebrity pins one notice on a board (4). You read your letterbox and glance at the board together (5)."
    >
      {(t) => (
        <>
          <Person x={70} y={115} color="#ec4899" scale={1.8} />
          <Caption x={70} y={195}>{t('Friend writes', 'A new post')}</Caption>
          <Badge x={42} y={70} n={1} />

          {[70, 150].map((y) => (
            <g key={y}>
              <Mailbox x={350} y={y - 25} />
              <Arrow d={`M110 110 Q 220 ${y} 342 ${y}`} />
            </g>
          ))}
          <Caption x={225} y={45} size={13} color="var(--primary)">{t('a copy to each', 'fan-out on write')}</Caption>
          <Badge x={300} y={45} n={2} />
          <Caption x={470} y={115}>{t('Your letterbox', 'Your timeline')}</Caption>
          <Badge x={410} y={45} n={3} />

          <Person x={70} y={340} color="#f97316" scale={1.8} />
          <text x="100" y="305" fontSize="26">⭐</text>
          <Caption x={70} y={420}>{t('Celebrity', 'Huge account')}</Caption>
          <rect x="290" y="285" width="180" height="100" rx="8" fill="#d9a066" stroke="#8a5a2b" strokeWidth="3" />
          <rect x="345" y="305" width="70" height="60" rx="3" fill="var(--surface)" />
          <path d="M357 322 h46 M357 336 h46 M357 350 h28" stroke="var(--muted)" strokeWidth="3" />
          <Caption x={380} y={415}>{t('One notice board', 'Fan-out on read')}</Caption>
          <Badge x={290} y={285} n={4} />
          <Arrow d="M112 340 H280" color="var(--warn)" />

          <Person x={700} y={225} color="#0ea5e9" scale={2.2} />
          <Caption x={700} y={325}>{t('You read both', 'Merged feed')}</Caption>
          <Badge x={745} y={180} n={5} />
          <Arrow d="M550 145 Q 630 150 665 205" />
          <Arrow d="M480 335 Q 600 335 665 265" color="var(--warn)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function PenFriendsIllustration() {
  return (
    <IllustrationFrame
      label="Pen friends number their letters, the post office keeps them in a PO box while one friend travels, and a reply says how far they have read."
      caption="Asha numbers each letter (1) and posts it. The post office (2) files it, then delivers it home (3). While Ravi travels, letters wait in a PO box (4). Ravi's reply says how far they got (5)."
    >
      {(t) => (
        <>
          <Person x={75} y={200} color="#ec4899" scale={2.2} />
          <Caption x={75} y={300}>Asha</Caption>
          <rect x="140" y="170" width="80" height="50" rx="5" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
          <path d="M140 170 l40 26 l40 -26" fill="none" stroke="var(--primary)" strokeWidth="2" />
          <Caption x={180} y={214} size={14}>#8</Caption>
          <Caption x={180} y={245} size={13}>{t('Numbered letter', 'Sequence number')}</Caption>
          <Badge x={140} y={170} n={1} />

          <path d="M300 160 l80 -45 l80 45 v100 h-160 z" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <text x="380" y="220" textAnchor="middle" fontSize="40">📮</text>
          <Caption x={380} y={285}>{t('Post office', 'Chat service')}</Caption>
          <Badge x={300} y={160} n={2} />
          <Arrow d="M228 196 H292" />

          <Person x={700} y={150} color="#14b8a6" scale={2.2} />
          <Caption x={700} y={250}>Ravi</Caption>
          <Arrow d="M468 165 Q 560 110 655 140" color="var(--accent)" />
          <Caption x={560} y={95} size={13} color="var(--accent-strong)">{t('delivered home', 'pushed if online')}</Caption>
          <Badge x={630} y={95} n={3} />

          <rect x="520" y="265" width="120" height="85" rx="8" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="3" />
          {['#6', '#7', '#8'].map((label, i) => (
            <Caption key={label} x={550 + i * 30} y={315} size={13} color="var(--warn)">{label}</Caption>
          ))}
          <Caption x={580} y={378}>{t('PO box', 'Offline inbox')}</Caption>
          <Badge x={520} y={265} n={4} />
          <Arrow d="M468 250 L512 285" color="var(--warn)" />

          <Arrow d="M700 275 Q 690 440 400 425 Q 160 420 90 320" color="var(--accent)" dashed />
          <rect x="230" y="385" width="220" height="44" rx="22" fill="var(--surface)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={340} y={413} size={14} color="var(--accent-strong)">{t('“Got up to letter 8”', 'Acknowledged: 8')}</Caption>
          <Badge x={230} y={385} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function SchoolOfficeIllustration() {
  return (
    <IllustrationFrame
      label="A teacher hands one notice to the school office, which checks parents' preferences and sends runners to deliver it."
      caption="A teacher (1) hands one notice to the office (2). The office checks how each parent wants to hear (3). Runners (4) take messages to the delivery companies (5), which reach the parents."
    >
      {(t) => (
        <>
          <Person x={70} y={220} color="#0ea5e9" scale={2.1} />
          <Caption x={70} y={315}>{t('Teacher', 'Calling service')}</Caption>
          <Badge x={38} y={170} n={1} />
          <Arrow d="M115 230 H205" />

          <rect x="215" y="180" width="160" height="110" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <text x="295" y="248" textAnchor="middle" fontSize="42">🏫</text>
          <Caption x={295} y={320}>{t('School office', 'Notification API')}</Caption>
          <Badge x={215} y={180} n={2} />

          <Box x={210} y={45} w={170} h={70} color="var(--accent-strong)" />
          <Caption x={295} y={75} size={13}>{t('Meera: SMS only', 'User 7: SMS')}</Caption>
          <Caption x={295} y={98} size={13}>{t('John: email', 'User 9: email')}</Caption>
          <Caption x={295} y={28} size={13} color="var(--accent-strong)">{t('Preferences', 'Preference store')}</Caption>
          <Badge x={380} y={45} n={3} />
          <path d="M295 120 V175" stroke="var(--muted)" strokeWidth="2.5" strokeDasharray="6 5" />

          {[
            { y: 150, icon: '✉️', name: 'Email company', system: 'Email provider' },
            { y: 265, icon: '📱', name: 'Text company', system: 'SMS provider' },
          ].map((lane) => (
            <g key={lane.name}>
              <Person x={480} y={lane.y} color="#f97316" scale={1.5} />
              <Arrow d={`M385 235 L450 ${lane.y}`} />
              <Arrow d={`M510 ${lane.y} H600`} color="var(--accent)" />
              <Box x={610} y={lane.y - 38} w={150} h={76} />
              <text x="685" y={lane.y} textAnchor="middle" fontSize="26">{lane.icon}</text>
              <Caption x={685} y={lane.y + 26} size={12}>{t(lane.name, lane.system)}</Caption>
            </g>
          ))}
          <Caption x={480} y={335}>{t('Runners', 'Channel workers')}</Caption>
          <Badge x={505} y={115} n={4} />
          <Badge x={760} y={112} n={5} />
          <Caption x={685} y={335}>{t('Delivery companies', 'Providers')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}
