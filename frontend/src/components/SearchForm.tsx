import { cn } from 'cn';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** A live search waits this long after the last key, so not every letter becomes a request. */
const PAUSE_MS = 200;

interface Props {
  label: string;
  /** What the list is filtered by now. */
  value: string;
  onSearch: (text: string) => void;
  /** Searches while typing, too. */
  live?: boolean;
  className?: string;
}

/** Searches on Enter or with the button. */
export function SearchForm({ label, value, onSearch, live, className }: Props) {
  const [text, setText] = useState(value);
  const asked = useRef(value);
  const timer = useRef<number>(undefined);
  const latestSearch = useRef(onSearch);
  useEffect(() => {
    latestSearch.current = onSearch;
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The back button of the browser changes the value from outside. The answer to an own search must not touch the
  // field, because the user may have typed further since then.
  useEffect(() => {
    if (value === asked.current) return;
    window.clearTimeout(timer.current);
    asked.current = value;
    setText(value);
  }, [value]);

  const search = (next: string) => {
    window.clearTimeout(timer.current);
    asked.current = next.trim();
    latestSearch.current(asked.current);
  };
  const searchIfChanged = (next: string) => {
    if (next.trim() !== asked.current) search(next);
  };

  return (
    <form
      role="search"
      className={cn('flex gap-2', className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (live) searchIfChanged(text);
        else search(text);
      }}
    >
      <Input
        type="search"
        aria-label={label}
        placeholder={label}
        value={text}
        maxLength={100}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          window.clearTimeout(timer.current);
          // Emptying the field, also with its own X button, brings the whole list back.
          if (!next) searchIfChanged(next);
          else if (live) timer.current = window.setTimeout(() => searchIfChanged(next), PAUSE_MS);
        }}
        // Whatever the user does next should already count with the search.
        onBlur={() => live && searchIfChanged(text)}
      />
      <Button type="submit" size="icon" aria-label="Keresés">
        <Search aria-hidden />
      </Button>
    </form>
  );
}
