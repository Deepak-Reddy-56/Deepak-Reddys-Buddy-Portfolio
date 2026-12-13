import { useSyncExternalStore } from 'react';
import type { Line } from '../../content/dialogue';

/**
 * A situational line Buddy is saying at a seat (outfit change, "you're back",
 * "ahem"). The seat shows it in place of its resting line until he leaves.
 */
export type ActiveQuip = { seat: string; line: Line; key: number };

/** The intro's final line is also the hero's resting caption. Keep its
 * reveal state independent of temporary quips and seat activation. */
export type HeroIntroCaption = 'idle' | 'pending' | 'speaking' | 'complete';
let heroIntroCaption: HeroIntroCaption = 'idle';

let current: ActiveQuip | null = null;
let counter = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const buddyQuip = {
  setHeroIntroCaption(state: HeroIntroCaption): void {
    if (heroIntroCaption === state) return;
    heroIntroCaption = state;
    emit();
  },
  say(seat: string, line: Line): void {
    current = { seat, line, key: ++counter };
    emit();
  },
  clear(seat?: string): void {
    if (!current || (seat && current.seat !== seat)) return;
    current = null;
    emit();
  },
  get current(): ActiveQuip | null {
    return current;
  },
};

export function useBuddyQuip(seat: string): ActiveQuip | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => (current && current.seat === seat ? current : null),
    () => null,
  );
}

/** Persists through the intro-to-director handoff and seat changes. */
export function useHeroIntroCaption(): HeroIntroCaption {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => heroIntroCaption,
    () => 'idle' as const,
  );
}
