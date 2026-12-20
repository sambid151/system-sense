import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for HTTP, TLS, API gateways and WebSockets. Numbers match each mapping table. */

export function CoffeeCounterIllustration() {
  return (
    <IllustrationFrame
      label="A customer orders a coffee with a note, and the staff reply with a numbered result slip."
      caption="A customer (1) asks for one coffee (2) and adds a note (3). The staff at the counter (4) reply with a result and the goods (5). Next visit, they will not remember."
    >
      {(t) => (
        <>
          <Person x={90} y={240} color="#0ea5e9" scale={2.2} />
          <Caption x={90} y={340}>{t('Customer', 'Client')}</Caption>
          <Badge x={55} y={185} n={1} />

          <rect x="190" y="90" width="230" height="56" rx="14" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
          <Caption x={305} y={124} size={14}>{t('“One coffee, please”', 'POST /orders')}</Caption>
          <Badge x={190} y={90} n={2} />
          <rect x="220" y="160" width="170" height="44" rx="8" fill="var(--surface)" stroke="var(--muted)" strokeWidth="2" strokeDasharray="6 5" />
          <Caption x={305} y={188} size={13}>{t('“No sugar”', 'Headers')}</Caption>
          <Badge x={220} y={160} n={3} />
          <Arrow d="M140 220 H560" />

          <rect x="575" y="240" width="190" height="70" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <Person x={670} y={205} color="#6d28d9" scale={1.9} />
          <text x="725" y="286" textAnchor="middle" fontSize="30">☕</text>
          <Caption x={650} y={345}>{t('Counter staff', 'Server')}</Caption>
          <Badge x={575} y={240} n={4} />

          <rect x="240" y="300" width="200" height="62" rx="10" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={340} y={328} size={14} color="var(--accent-strong)">{t('“Here you are”', '201 Created')}</Caption>
          <Caption x={340} y={350} size={12} color="var(--danger)">{t('or “Sold out”', 'or 409, 503 …')}</Caption>
          <Badge x={240} y={300} n={5} />
          <Arrow d="M560 285 Q 500 331 450 331" color="var(--accent)" />
          <Arrow d="M232 331 Q 170 331 140 290" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}

export function IdCardIllustration() {
  return (
    <IllustrationFrame
      label="A visitor checks an officer's ID card issued by a trusted office, they agree a secret, and an onlooker sees only scrambled letters."
      caption="You (1) check the officer's ID card (2), issued by an office you already trust (3). Together you agree a secret code (4). Someone peeking (5) sees only scrambled letters."
    >
      {(t) => (
        <>
          <Person x={90} y={230} color="#0ea5e9" scale={2.2} />
          <Caption x={90} y={330}>{t('You', 'Client')}</Caption>
          <Badge x={55} y={175} n={1} />
          <Person x={710} y={230} color="#6d28d9" scale={2.2} />
          <Caption x={710} y={330}>{t('The officer', 'Server')}</Caption>

          <rect x="520" y="150" width="120" height="80" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <circle cx="548" cy="180" r="13" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
          <path d="M572 175 h52 M572 190 h40 M535 212 h88" stroke="var(--muted)" strokeWidth="3" />
          <Caption x={580} y={255} size={13}>{t('ID card', 'Certificate')}</Caption>
          <Badge x={520} y={150} n={2} />

          <path d="M330 75 l70 -38 l70 38 z" fill="var(--primary)" />
          <path d="M345 80 v40 M375 80 v40 M425 80 v40 M455 80 v40" stroke="var(--primary)" strokeWidth="8" />
          <Caption x={400} y={148}>{t('Trusted office', 'Certificate authority')}</Caption>
          <Badge x={330} y={75} n={3} />
          <Arrow d="M485 100 Q 560 100 580 143" dashed />
          <Arrow d="M510 190 H140" color="var(--accent)" />

          <rect x="290" y="240" width="220" height="56" rx="28" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={400} y={274} color="var(--accent-strong)">{t('🤫 Secret code', '🔑 Session keys')}</Caption>
          <Badge x={290} y={240} n={4} />
          <Arrow d="M145 268 H280" color="var(--accent)" />
          <Arrow d="M655 268 H520" color="var(--accent)" />

          <Person x={400} y={370} color="#64748b" scale={1.6} />
          <Caption x={530} y={385} size={16} color="var(--danger)">x9#Qv!7k@</Caption>
          <Caption x={400} y={442} size={13} color="var(--danger)">{t('Someone peeking', 'Eavesdropper')}</Caption>
          <Badge x={360} y={350} n={5} />
          <Arrow d="M400 340 V302" color="var(--danger)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function SecurityDeskIllustration() {
  return (
    <IllustrationFrame
      label="Visitors pass one security desk in a mall that checks passes, limits crowds and directs them to shops."
      caption="A visitor (1) meets one security desk (2). It checks the pass (3), limits how often people enter (4) and points them to the right shop (5). Shops no longer check passes."
    >
      {(t) => (
        <>
          <Person x={75} y={225} color="#f97316" scale={2} />
          <Caption x={75} y={315}>{t('Visitor', 'API client')}</Caption>
          <Badge x={42} y={175} n={1} />
          <Arrow d="M115 235 H238" />

          <rect x="250" y="220" width="190" height="80" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <Person x={345} y={185} color="#1d4ed8" scale={1.8} />
          <Caption x={345} y={330}>{t('Security desk', 'API gateway')}</Caption>
          <Badge x={250} y={220} n={2} />

          <rect x="190" y="65" width="140" height="55" rx="10" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={260} y={99} size={13} color="var(--accent-strong)">{t('🎫 Pass check', '🔑 Verify token')}</Caption>
          <Badge x={190} y={65} n={3} />
          <rect x="355" y="65" width="140" height="55" rx="10" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="2.5" />
          <Caption x={425} y={99} size={13} color="var(--warn)">{t('🚦 5 a minute', '🚦 Rate limit')}</Caption>
          <Badge x={495} y={65} n={4} />
          <path d="M290 128 L325 150 M400 128 L365 150" stroke="var(--muted)" strokeWidth="2" />

          {[
            { y: 120, name: 'Books', system: 'Orders' },
            { y: 225, name: 'Shoes', system: 'Users' },
            { y: 330, name: 'Food', system: 'Search' },
          ].map((shop) => (
            <g key={shop.name}>
              <rect x="610" y={shop.y} width="140" height="70" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.5" />
              <path d={`M610 ${shop.y} h140 l-10 -18 h-120 z`} fill="var(--accent)" />
              <Caption x={680} y={shop.y + 42}>{t(shop.name, shop.system)}</Caption>
              <Arrow d={`M450 ${shop.y === 120 ? 240 : shop.y === 225 ? 260 : 280} L600 ${shop.y + 35}`} color="var(--accent)" />
            </g>
          ))}
          <Caption x={680} y={430}>{t('Shops', 'Services')}</Caption>
          <Badge x={750} y={330} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}

export function PhoneCallIllustration() {
  return (
    <IllustrationFrame
      label="Two people on an open phone line can each speak at any time, and if the line drops one calls back."
      caption="You (1) keep a phone line open (2). Your friend can speak first (3) and you can speak any time (4). If the line drops, you call back and ask what you missed (5)."
    >
      {(t) => (
        <>
          <Person x={95} y={220} color="#0ea5e9" scale={2.2} />
          <text x="130" y="185" fontSize="30">📱</text>
          <Caption x={95} y={320}>{t('You', 'Client')}</Caption>
          <Badge x={58} y={165} n={1} />
          <Person x={705} y={220} color="#6d28d9" scale={2.2} />
          <Caption x={705} y={320}>{t('Your friend', 'Server')}</Caption>

          <path d="M160 215 H640 M160 245 H640" stroke="var(--primary)" strokeWidth="4" />
          <Caption x={400} y={236} size={13}>{t('the line stays open', 'one open connection')}</Caption>
          <Badge x={210} y={230} n={2} />

          <rect x="400" y="70" width="230" height="56" rx="18" fill="var(--surface-2)" stroke="var(--accent-strong)" strokeWidth="2.5" />
          <Caption x={515} y={104} size={13} color="var(--accent-strong)">{t('“Guess what just happened!”', 'Server push')}</Caption>
          <Badge x={630} y={70} n={3} />
          <Arrow d="M625 172 H180" color="var(--accent)" />

          <rect x="170" y="310" width="200" height="56" rx="18" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="2.5" />
          <Caption x={270} y={344} size={13} color="var(--primary)">{t('“Tell me more”', 'Client message')}</Caption>
          <Badge x={170} y={310} n={4} />
          <Arrow d="M175 286 H620" />

          <rect x="240" y="390" width="320" height="52" rx="26" fill="var(--surface-2)" stroke="var(--danger)" strokeWidth="2.5" strokeDasharray="7 6" />
          <Caption x={400} y={422} size={14} color="var(--danger)">{t('📵 Line drops → call back', 'Disconnect → reconnect')}</Caption>
          <Badge x={240} y={390} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
