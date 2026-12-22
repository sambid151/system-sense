import { Card } from '../components/ui';
import { usePageTitle } from '../lib/pageTitle';

export function About() {
  usePageTitle('About');
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">About</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">How this site works</h1>
      <div className="mt-6 space-y-4 leading-relaxed text-ink/90">
        <p>
          SystemSense is a personal study site for system design. Each concept follows the same path: a real-life analogy, an explanation that maps the analogy onto the real mechanism (including where the analogy stops being accurate), trade-offs, a simulation with a concrete challenge where there is a mechanism to play with, and a short scenario quiz.
        </p>
        <p>
          The simulations are deliberately small models. They are seeded, so pressing Reset gives the same run again, and they exaggerate effects so the trade-off is visible in a few seconds. Treat their numbers as illustrations of a shape (queues grow, tails lengthen, keys move), not as benchmarks for real products.
        </p>
      </div>
      <Card className="mt-8 p-5">
        <h2 className="font-semibold text-ink">Under the hood</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>React, TypeScript and Vite, styled with Tailwind CSS.</li>
          <li>Each module’s simulations load on demand.</li>
          <li>Progress is kept in your browser’s localStorage (no account, no server).</li>
          <li>Light and dark themes; keyboard search with Ctrl K.</li>
        </ul>
      </Card>
    </div>
  );
}
