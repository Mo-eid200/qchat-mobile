// OpenQCore symbols v1.2.0. This file comes from the openqcore-symbols library: change it there, then run its sync.
/** OpenQCore living ink: from a name to finished layers. */
import { record, type Layer } from "./ink-core";
import { ICONS, STATES, isState, moved, type InkName } from "./ink-symbols";

export type { Layer } from "./ink-core";
export { ICON_NAMES, STATE_NAMES, isState, planSymbol } from "./ink-symbols";
export type { IconName, InkName, StateName } from "./ink-symbols";

/** OpenQCore lapis: the wash under the ink. */
export const INK_ACCENT = "#6f9cf5";
/** The same lapis, as strong as the line over it: a faint grey line gets a quiet wash (CSS). */
export const INK_ACCENT_SOFT = "oklch(from currentColor 0.699 0.140 262.9 / calc(alpha * clamp(0.5, l * 1.05, 1)))";
export const INK_VIEWBOX = "-1 -1 26 26";
/** Seconds of the one-time move of an everyday symbol. */
export const TOUCH_SECONDS = 0.7;
/** Drawn frames per second: slow enough to look drawn, quick enough to flow. */
export const INK_FPS = 24;
/** The moment of each state shown when motion is off. */
const REST = 0.62;

const still = new Map<InkName, Layer[]>();

/** The symbol at rest (kept, so a long list costs one drawing). */
export function inkStill(name: InkName): Layer[] {
  let l = still.get(name);
  if (!l) {
    l = isState(name) ? record(STATES[name][1], REST, 3, 1.1) : record(ICONS[name][0], 1, 3, 1.2);
    still.set(name, l);
  }
  return l;
}

/** The symbol `seconds` into its motion; null when a one-time move is over. */
export function inkFrame(name: InkName, seconds: number, once = false): Layer[] | null {
  const hand = Math.floor(seconds * 7) % 24;             // the unsteady hand
  if (isState(name)) {
    const [d, draw] = STATES[name];
    if (once && seconds >= d) return null;
    return record(draw, once ? seconds / d : (seconds / d) % 1, hand, 1.1);
  }
  const t = seconds / TOUCH_SECONDS;
  if (t >= 1) return null;
  const [draw, m] = ICONS[name];
  return record(moved(draw, m, t), t, 3, 1.2);
}
