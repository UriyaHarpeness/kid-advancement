import { useLayoutEffect, type RefObject } from 'react';

/** A new page starts from its top, wherever the last one was scrolled to. */
export function useScrollReset(ref: RefObject<HTMLElement | null>, page: string): void {
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [ref, page]);
}
