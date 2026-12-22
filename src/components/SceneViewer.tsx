import type { Scene } from '../types';
import { describeScene } from '../lib/sceneText';
import { DiagramViewer } from './DiagramViewer';
import { SceneSvg } from './SceneSvg';

function TextVersion({ scene }: { scene: Scene }) {
  const { parts, links } = describeScene(scene);
  return (
    <div className="space-y-3">
      <div>
        <p className="font-semibold">What is in it</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          {parts.map((p) => (
            <li key={p.label}>
              {p.label}
              {p.detail && <span className="text-muted">: {p.detail}</span>}
            </li>
          ))}
        </ul>
      </div>
      {links.length > 0 && (
        <div>
          <p className="font-semibold">How it connects</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            {links.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

/** The full-screen viewer for a scene. Loaded on demand: most readers never open it. */
export default function SceneViewer({ scene, label, activeStep, returnFocusTo, onClose }: { scene: Scene; label?: string; activeStep?: number; returnFocusTo: HTMLElement | null; onClose: () => void }) {
  return (
    <DiagramViewer title={label ?? 'Diagram'} caption={scene.caption} textVersion={<TextVersion scene={scene} />} returnFocusTo={returnFocusTo} onClose={onClose}>
      {(width) => <SceneSvg scene={scene} label={label} activeStep={activeStep} width={width} />}
    </DiagramViewer>
  );
}
