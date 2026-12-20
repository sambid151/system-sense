import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

export function MetroGateIllustration() {
  return (
    <IllustrationFrame
      label="Commuters take tokens from a dispenser that refills steadily; those without a token wait outside the gate."
      caption="A crowd of commuters (1) reaches the token dispenser (2), which refills at a steady pace (3). Those with a token pass the gate (4); the rest are told to wait (5)."
    >
      {(t) => (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Person key={i} x={50 + (i % 2) * 36} y={180 + i * 45} color={['#7c3aed', '#0ea5e9', '#ec4899', '#f59e0b'][i]} />
          ))}
          <Caption x={68} y={380}>{t('Commuters', 'Requests')}</Caption>
          <Badge x={100} y={160} n={1} />
          <rect x={250} y={130} width="150" height="190" rx="14" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx={285 + (i % 3) * 40} cy={175 + Math.floor(i / 3) * 40} r="15" fill={i < 6 ? 'var(--accent)' : 'var(--surface)'} stroke="var(--accent)" />
          ))}
          <Caption x={325} y={350}>{t('Token dispenser', 'Token bucket')}</Caption>
          <Badge x={402} y={130} n={2} />
          <path d="M325 40 v60" stroke="var(--accent)" strokeWidth="4" strokeDasharray="6 8" />
          <Caption x={440} y={70} size={14} color="var(--accent-strong)">{t('1 new token each second', 'refill rate')}</Caption>
          <Badge x={300} y={40} n={3} />
          <path d="M540 150 V 260 M590 150 V 260" stroke="var(--text)" strokeWidth="8" />
          <path d="M540 190 H 590" stroke="var(--accent)" strokeWidth="6" />
          <Person x={700} y={200} color="#10b981" scale={1.3} />
          <Caption x={700} y={270}>{t('Platform', 'API servers')}</Caption>
          <Badge x={595} y={140} n={4} />
          <Arrow d="M115 240 C 170 220, 200 220, 242 220" />
          <Arrow d="M408 215 H 528" color="var(--accent)" />
          <Arrow d="M596 205 H 668" color="var(--accent)" />
          <rect x={530} y={360} width="200" height="52" rx="8" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="2.5" />
          <Caption x={630} y={391} size={14} color="var(--warn)">{t('No token: wait', '429 Retry-After')}</Caption>
          <Badge x={735} y={360} n={5} />
          <Arrow d="M380 325 C 420 390, 470 388, 522 386" color="var(--warn)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function TriageIllustration() {
  return (
    <IllustrationFrame
      label="Patients arrive at an emergency room where a triage nurse sends urgent cases to doctors and minor cases to a clinic."
      caption="Too many patients (1) arrive. A triage nurse (2) sends urgent cases to the doctors (3), minor ones to a clinic (4), and asks ambulances to divert when full (5)."
    >
      {(t) => (
        <>
          {[0, 1, 2, 3].map((i) => (
            <Person key={i} x={45 + (i % 2) * 40} y={170 + i * 46} color={['#ef4444', '#f59e0b', '#0ea5e9', '#7c3aed'][i]} />
          ))}
          <Caption x={66} y={375}>{t('Patients', 'Requests')}</Caption>
          <Badge x={105} y={150} n={1} />
          <Person x={290} y={220} color="#7c3aed" scale={2} />
          <rect x={302} y={215} width="22" height="30" fill="#fff" stroke="#7c3aed" />
          <Caption x={290} y={310}>{t('Triage nurse', 'Admission control')}</Caption>
          <Badge x={245} y={150} n={2} />
          <rect x={540} y={40} width="220" height="110" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2.5" />
          <Person x={600} y={100} color="#10b981" />
          <Person x={660} y={100} color="#10b981" />
          <Caption x={650} y={170}>{t('Doctors', 'Server capacity')}</Caption>
          <Badge x={762} y={42} n={3} />
          <rect x={560} y={230} width="200" height="90" rx="12" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="2.5" />
          <text x={660} y={285} textAnchor="middle" fontSize="34">🏥</text>
          <Caption x={660} y={342}>{t('Clinic for minor cases', 'Degrade / retry later')}</Caption>
          <Badge x={762} y={232} n={4} />
          <text x={240} y={430} fontSize="34">🚑</text>
          <Caption x={420} y={425} color="var(--danger)">{t('“We are full, divert!”', 'Backpressure upstream')}</Caption>
          <Badge x={300} y={400} n={5} />
          <Arrow d="M100 240 C 160 215, 200 215, 248 218" />
          <Arrow d="M340 200 C 420 150, 460 100, 530 95" color="var(--accent)" />
          <Arrow d="M340 250 C 430 280, 480 275, 550 272" color="var(--warn)" dashed />
          <Arrow d="M260 325 C 200 380, 130 390, 90 340" color="var(--danger)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function HelplineIllustration() {
  return (
    <IllustrationFrame
      label="Callers redial a jammed helpline. Waiting longer at random helps, and a lines-busy message stops dialling."
      caption="Callers (1) redial a jammed helpline (2). Waiting longer each time (3), at random moments (4), lets it recover. A “lines busy” message (5) stops calls altogether for a while."
    >
      {(t) => (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <Person x={70} y={100 + i * 110} color={['#7c3aed', '#0ea5e9', '#ec4899'][i]} />
              <text x={96} y={95 + i * 110} fontSize="24">📞</text>
            </g>
          ))}
          <Caption x={80} y={420}>{t('Callers', 'Clients')}</Caption>
          <Badge x={35} y={70} n={1} />
          <rect x={600} y={110} width="160" height="170" rx="12" fill="var(--surface-2)" stroke="var(--danger)" strokeWidth="3" />
          <Person x={650} y={200} color="#ef4444" />
          <Person x={710} y={200} color="#ef4444" />
          <Caption x={680} y={305}>{t('Jammed helpline', 'Overloaded service')}</Caption>
          <Badge x={762} y={112} n={2} />
          <rect x={280} y={50} width="180" height="80" rx="10" fill="var(--primary-soft)" stroke="var(--primary)" />
          <text x={370} y={82} textAnchor="middle" fontSize="22">⏳</text>
          <Caption x={370} y={115} size={13}>{t('Wait 1, 2, 4 min', 'Exponential backoff')}</Caption>
          <Badge x={462} y={50} n={3} />
          <rect x={280} y={180} width="180" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={370} y={214} textAnchor="middle" fontSize="22">🎲</text>
          <Caption x={370} y={245} size={13}>{t('At random moments', 'Jitter')}</Caption>
          <Badge x={462} y={180} n={4} />
          <rect x={280} y={330} width="200" height="70" rx="10" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="2.5" />
          <Caption x={380} y={372} size={14} color="var(--warn)">{t('“Lines are busy”', 'Circuit breaker open')}</Caption>
          <Badge x={482} y={330} n={5} />
          <Arrow d="M115 100 C 190 90, 220 90, 272 90" />
          <Arrow d="M115 215 C 190 220, 220 220, 272 220" color="var(--accent)" />
          <Arrow d="M115 325 C 190 360, 220 365, 272 365" color="var(--warn)" dashed />
          <Arrow d="M466 90 C 540 100, 560 140, 592 160" />
          <Arrow d="M466 220 H 592" color="var(--accent)" />
        </>
      )}
    </IllustrationFrame>
  );
}
