import { type RefObject, useLayoutEffect, useState } from 'react';

/**
 * Tells whether the clamped text of the element has more lines than what is visible. It depends on the width, so it
 * is measured again when the element is resized. While `active` is false (the text is open) the last answer stays.
 */
export function useIsCut(ref: RefObject<HTMLElement | null>, active: boolean, text: string): boolean {
  const [cut, setCut] = useState(false);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    const measure = () => setCut(element.scrollHeight > element.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, active, text]);

  return cut;
}
