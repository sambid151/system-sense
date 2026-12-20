import type { RichLesson } from '../../../types';
import { e, n } from '../../notes/dsl';

export const tlsLesson: RichLesson = {
  everyday: {
    scenario: [
      'You ask to see the officer’s **ID card**, issued by an office you already trust.',
      'You check the card really belongs to the **person in front of you**.',
      'Together you agree a **secret code** that was never spoken aloud.',
      'Anyone peeking at your notes sees only **scrambled letters**.',
    ],
    mapping: [
      ['You', 'Client', 1],
      ['ID card', 'Certificate', 2],
      ['Office that issued it', 'Certificate authority', 3],
      ['Agreed secret code', 'Session keys', 4],
      ['Someone peeking', 'Eavesdropper', 5],
    ],
    why: 'Knowing who you are talking to, then sharing a secret, gives a private conversation.',
    differs: [
      'Keys are agreed with **public-key maths**: both sides compute them, and they are never sent.',
      'A face can be compared with a photo. A server proves identity by **signing** with its private key.',
      'Onlookers can still see **which server** you contact and how much you send.',
    ],
  },

  whatIsIt: [
    '**TLS** gives privacy, tamper detection and proof of the server’s identity.',
    '**HTTPS** is HTTP sent inside TLS.',
    'A **certificate** ties a domain name to a public key.',
    'A **certificate authority** signs it, and your device already trusts that authority.',
  ],

  whyNeed: {
    before: ['Data travels as plain text that anyone on the path can read or change.'],
    atScale: ['Public Wi-Fi, many networks in between, and fake servers cannot be trusted.'],
    benefits: ['**Private**: others cannot read it.', '**Intact**: changes are detected.', '**Authentic**: you reached the real site.'],
  },

  steps: [
    { title: 'Client hello', detail: 'The client offers the versions and ciphers it supports, plus its half of a key exchange.' },
    { title: 'Server hello and certificate', detail: 'The server sends its half, its certificate and a signature made with its private key.' },
    { title: 'Verify', detail: 'The client checks the name, the dates, the authority’s signature and the server’s signature.' },
    { title: 'Derive the keys', detail: 'Each side combines the two halves and gets the same secret.' },
    { title: 'Exchange encrypted data', detail: 'Fast symmetric encryption from here on. TLS 1.3 needs about one round trip to get here.' },
  ],

  architecture: {
    caption: 'The server proves its identity with a certificate, both sides derive the same keys, then data flows encrypted. Pick a step number to highlight it.',
    height: 560,
    nodes: [
      n('ca', 500, 90, 'shield', 'Certificate authority', { sub: 'signed earlier', size: 'sm' }),
      n('cl', 140, 280, 'user', 'Client', { sub: 'trusts the CA', tone: 'primary', size: 'sm' }),
      n('srv', 860, 280, 'server', 'Server', { sub: 'holds private key', tone: 'accent', size: 'sm' }),
      n('key', 500, 470, 'key', 'Session keys', { sub: 'same on both', tone: 'warn', size: 'sm' }),
    ],
    edges: [
      e('cl', 'srv', '1 · hello', { step: 1, flow: true, tone: 'primary', bend: -90 }),
      e('srv', 'cl', '2 · certificate', { step: 2, flow: true, tone: 'accent' }),
      e('ca', 'srv', undefined, { step: 2, dashed: true }),
      e('cl', 'ca', '3 · verify', { step: 3, dashed: true, tone: 'primary' }),
      e('cl', 'key', '4 · derive', { step: 4, dashed: true, tone: 'warn' }),
      e('srv', 'key', undefined, { step: 4, dashed: true, tone: 'warn' }),
      e('cl', 'srv', '5 · encrypted data', { step: 5, flow: true, tone: 'accent', bend: 90 }),
    ],
  },

  components: [
    { name: 'Certificate', role: 'Binds a name to a public key.' },
    { name: 'Private key', role: 'Kept secret by the server to prove it owns the certificate.' },
    { name: 'Certificate authority', role: 'A signer that devices already trust.' },
    { name: 'Session keys', role: 'Encrypt the data for this connection.' },
  ],

  advantages: ['Privacy and integrity.', 'Proves the server’s identity.', 'Required by browsers for many features.'],
  tradeoffPoints: ['A handshake adds delay to new connections.', 'Certificates **expire** and must be renewed.', 'Private keys must be protected.', 'Network tools can no longer read the traffic.'],
  whenToUse: ['All public traffic.', 'Traffic between your own services, often as mutual TLS.'],
  whenNot: ['There is no good reason to skip it on the internet.', 'It does not replace checking **who the user is**; that still needs sign-in.'],

  comparison: {
    columns: ['Where TLS ends', 'Strength', 'Weakness'],
    rows: [
      ['At the load balancer or proxy', 'One place to manage certificates', 'The inner hop may be plain'],
      ['Re-encrypted to the service', 'Private the whole way', 'More certificates and CPU'],
      ['Mutual TLS', 'Both sides prove identity', 'Needs certificate automation'],
    ],
  },

  example: { title: 'An expired certificate' },

  takeaways: [
    'TLS encrypts, protects from tampering and proves the server’s name.',
    'Keys are agreed, never sent.',
    'Automate renewal and alert before expiry.',
    'Use mutual TLS where services must verify each other.',
  ],

  related: [
    { slug: 'http', why: 'What it protects.' },
    { slug: 'tcp', why: 'What it runs on.' },
    { slug: 'reverse-proxy', why: 'Where it often ends.' },
    { slug: 'api-gateway', why: 'A common place to terminate it.' },
  ],

  tryThis: [],
  comparisonTitle: 'Where the encryption ends',

  extraQuiz: [
    {
      kind: 'Scenario',
      question: 'On public Wi-Fi you visit your bank over HTTPS. What can the Wi-Fi owner usually learn?',
      options: ['Your password', 'Which server you connected to and roughly how much data moved', 'Your account balance', 'Nothing at all, not even that you connected'],
      answer: 1,
      explanation: 'TLS hides the content, not the fact that you are talking to that server.',
      feedback: ['It is inside the encrypted data.', 'Right: the destination and traffic size stay visible.', 'The page content is encrypted.', 'Addresses and usually the server name are visible.'],
    },
  ],

  guided: {
    scenario: [
      { stage: 'First visit', happens: 'A browser connects to your shop.', response: 'It checks the certificate is for this name, in date and signed by a trusted authority.' },
      { stage: 'Shopping', happens: 'Sign-in and card details are sent.', response: 'Everything is encrypted with the session keys.' },
      { stage: 'An impostor', happens: 'A fake Wi-Fi hotspot pretends to be your shop.', response: 'It has no matching private key and certificate, so the browser **refuses**.' },
      { stage: 'Renewal fails', happens: 'A scheduled renewal job has been broken for weeks and the certificate expires.', response: 'Browsers warn and apps stop connecting.' },
      { stage: 'Prevent it', happens: 'The team reviews the outage.', response: 'Automate renewal and alert **weeks** before expiry.' },
    ],
    moreTables: [
      {
        title: 'What TLS does and does not do',
        columns: ['Concern', 'Covered by TLS?', 'If not, use'],
        rows: [
          ['Reading data in transit', 'Yes', ''],
          ['Changing data in transit', 'Yes', ''],
          ['Data stored on disk', 'No', 'Encryption at rest'],
          ['Who the user is', 'No, unless client certificates', 'Sign-in and tokens'],
        ],
      },
    ],
  },
};
