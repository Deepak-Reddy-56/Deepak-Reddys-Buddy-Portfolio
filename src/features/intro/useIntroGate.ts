import { useCallback, useRef, useState } from 'react';

export type IntroEnd = 'done' | 'skip';

/**
 * Every fresh page load starts at the intro, including refreshes and return
 * visits. Finishing or skipping dismisses it only for this mounted page.
 * Replay explicitly starts a new run without reloading.
 */
export function useIntroGate(skipInitial = false) {
  const counter = useRef(1);
  const [runKey, setRunKey] = useState(skipInitial ? 0 : 1);

  const finish = useCallback((_reason: IntroEnd) => {
    setRunKey(0);
  }, []);

  const replay = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setRunKey(++counter.current);
  }, []);

  return { active: runKey > 0, runKey, finish, replay };
}
