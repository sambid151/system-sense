import type { KeyboardEvent } from 'react';

/**
 * WAI-ARIA radio group keyboard support, shared by every role="radiogroup" in the app.
 * One radio is in the tab order (roving tabindex); arrow keys move focus and selection together.
 */

/** Which radio an arrow/Home/End key moves to, or null when the key is not a radio-group key. */
export function nextRadioIndex(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  const from = current < 0 ? 0 : current;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (from + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (from - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

/** Only the selected radio is tabbable; when nothing is selected the first one is. */
export function radioTabIndex(index: number, selectedIndex: number): 0 | -1 {
  return index === selectedIndex || (selectedIndex < 0 && index === 0) ? 0 : -1;
}

/** Put on the role="radiogroup" element. Moves focus to the next enabled radio and selects it. */
export function onRadioGroupKeyDown(e: KeyboardEvent<HTMLElement>): void {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const radios = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')).filter((r) => !r.hasAttribute('disabled'));
  const target = nextRadioIndex(e.key, radios.indexOf(document.activeElement as HTMLElement), radios.length);
  if (target === null) return;
  e.preventDefault();
  radios[target].focus();
  radios[target].click();
}
