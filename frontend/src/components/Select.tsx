import { cn } from 'cn';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Select as Radix } from 'radix-ui';
import type { ComponentProps } from 'react';

export interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string>
  extends Pick<ComponentProps<'button'>, 'id' | 'aria-label' | 'aria-invalid' | 'aria-describedby' | 'disabled'> {
  /** Null while nothing is chosen, then the placeholder is shown. */
  value: T | null;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  /** The form cannot be sent until something is chosen. */
  required?: boolean;
  /** With more columns a long list is visible without scrolling. */
  columns?: number;
  className?: string;
}

// Radix does not allow an empty value, but "all" is an empty one in the filters.
const toItem = (value: string) => `=${value}`;
const scrollButton = 'flex h-6 items-center justify-center';

/** A dropdown whose list looks like the menu of the header. The browser would draw its own list as a rectangle. */
export function Select<T extends string>(props: Props<T>) {
  const { value, options, onChange, placeholder = '', required, columns = 1, className, disabled, ...trigger } = props;
  const chosen = options.find((option) => option.value === value);
  const labels = [placeholder, ...options.map(({ label }) => label)];

  return (
    // Radix puts a hidden field beside the button, which must not count in the spacing of the form.
    <div className="contents">
      <Radix.Root
        value={chosen ? toItem(chosen.value) : ''}
        onValueChange={(item) => onChange(item.slice(1) as T)}
        disabled={disabled}
        required={required}
      >
        <Radix.Trigger
          {...trigger}
          data-slot="select"
          className={cn(
            'border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive flex h-9 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-md border bg-white px-3 text-left text-sm whitespace-nowrap shadow-xs outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
        >
          <span className="grid min-w-0">
            <span className="truncate">{chosen?.label ?? placeholder}</span>
            {/* Keeps the field as wide as its longest option, so nothing moves when another one is chosen. */}
            <span className="invisible h-0 overflow-hidden" aria-hidden>
              {labels.map((label) => (
                <span key={label} className="block">
                  {label}
                </span>
              ))}
            </span>
          </span>
          <ChevronDown className="text-muted-foreground size-4 shrink-0" aria-hidden />
        </Radix.Trigger>
        <Radix.Portal>
          <Radix.Content
            position="popper"
            sideOffset={6}
            collisionPadding={8}
            className="bg-popover text-popover-foreground z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-(--radix-select-trigger-width) overflow-hidden rounded-md border shadow-md"
          >
            <Radix.ScrollUpButton className={scrollButton}>
              <ChevronUp className="size-4" aria-hidden />
            </Radix.ScrollUpButton>
            <Radix.Viewport
              // The order goes down in the first column, then in the next one.
              className="grid grid-flow-col p-1"
              style={{ gridTemplateRows: `repeat(${Math.ceil(options.length / columns)}, auto)` }}
            >
              {options.map((option) => (
                <Radix.Item
                  key={option.value}
                  value={toItem(option.value)}
                  className="data-highlighted:bg-accent flex cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-2 text-sm outline-none select-none data-[state=checked]:font-semibold"
                >
                  <Radix.ItemText>{option.label}</Radix.ItemText>
                  <Radix.ItemIndicator>
                    <Check className="size-4" aria-hidden />
                  </Radix.ItemIndicator>
                </Radix.Item>
              ))}
            </Radix.Viewport>
            <Radix.ScrollDownButton className={scrollButton}>
              <ChevronDown className="size-4" aria-hidden />
            </Radix.ScrollDownButton>
          </Radix.Content>
        </Radix.Portal>
      </Radix.Root>
    </div>
  );
}
