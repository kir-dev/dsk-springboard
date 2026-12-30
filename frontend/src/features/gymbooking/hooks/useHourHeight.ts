import { type RefObject, useLayoutEffect, useState } from 'react';

/** Under this the text of a half hour long booking would not be readable, so then the page scrolls. */
const SMALLEST = 24;
const LARGEST = 56;
/** What stays free under the calendar. */
const MARGIN = 12;

/** The height of an hour with which the element fills the window, so the whole calendar is visible without scrolling. */
export function useHourHeight(ref: RefObject<HTMLElement | null>, hours: number): number {
  const [height, setHeight] = useState(SMALLEST);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => {
      const top = element.getBoundingClientRect().top + window.scrollY;
      const fitting = Math.floor((document.documentElement.clientHeight - top - MARGIN) / hours);
      setHeight(Math.min(LARGEST, Math.max(SMALLEST, fitting)));
    };
    measure();
    // The window can change, and also the content above the calendar.
    window.addEventListener('resize', measure);
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, [ref, hours]);

  return height;
}
