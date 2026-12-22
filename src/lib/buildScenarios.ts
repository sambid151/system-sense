/** The "Build a system" scenarios. Separate from the capacity model so the learning store can list them without loading the model. */

export interface Scenario {
  id: string;
  title: string;
  story: string;
  rps: number;
  staticShare: number;
  writeShare: number; // share of dynamic requests that are writes
  writeBurst: number; // peak multiplier on writes without a queue
  goals: { p95Ms: number; budget: number; noSpof: boolean };
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'photo-app',
    title: 'Photo-sharing app launch',
    story: 'Your app is featured in the app store. 20,000 requests/s, most of them images and profile reads.',
    rps: 20_000,
    staticShare: 0.6,
    writeShare: 0.1,
    writeBurst: 1.5,
    goals: { p95Ms: 200, budget: 9_000, noSpof: true },
  },
  {
    id: 'flash-sale',
    title: 'Festival flash sale',
    story: 'A midnight sale: 40,000 requests/s and a flood of orders in the first minute. Orders must not be lost.',
    rps: 40_000,
    staticShare: 0.3,
    writeShare: 0.3,
    writeBurst: 3,
    goals: { p95Ms: 300, budget: 25_000, noSpof: true },
  },
  {
    id: 'news-site',
    title: 'Breaking-news website',
    story: 'An election result goes live. 120,000 requests/s, nearly all of them reads of the same few articles.',
    rps: 120_000,
    staticShare: 0.8,
    writeShare: 0.01,
    writeBurst: 1.2,
    goals: { p95Ms: 150, budget: 12_000, noSpof: true },
  },
];
