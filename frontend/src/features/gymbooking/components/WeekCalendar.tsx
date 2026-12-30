import { cn } from 'cn';
import { type MouseEvent, useRef } from 'react';
import { type Day, formatDay, formatMinutes, range, today } from '@/lib/time';
import { useHourHeight } from '../hooks/useHourHeight';
import { isBookable, type Rules, type Selection, type TakenSlot } from '../utils/slots';

interface Props {
  days: Day[];
  rules: Rules;
  taken: TakenSlot[];
  selection: Selection | null;
  /** The only visible day on small screens. */
  activeDay: Day;
  onDayChange: (day: Day) => void;
  /** An empty place was clicked. Guests cannot book, so for them nothing happens. */
  onPick?: (day: Day, minutes: number) => void;
  /** An own booking was clicked, or for managers any booking. */
  onOpen: (slot: TakenSlot) => void;
}

export function WeekCalendar(props: Props) {
  const { days, rules, taken, selection, activeDay, onDayChange, onPick, onOpen } = props;
  const grid = useRef<HTMLDivElement>(null);
  const hourHeight = useHourHeight(grid, (rules.close - rules.open) / 60);
  // Keeps two bookings apart that follow each other.
  const gap = hourHeight < 32 ? 2 : 4;
  const hours = range(rules.open, rules.close - 60, 60);
  const topOf = (minutes: number) => ((minutes - rules.open) / 60) * hourHeight;
  const place = (start: number, end: number) => ({
    top: topOf(start) + gap / 2,
    height: topOf(end) - topOf(start) - gap,
  });

  const pick = (day: Day) => (event: MouseEvent<HTMLDivElement>) => {
    const y = event.clientY - event.currentTarget.getBoundingClientRect().top;
    onPick?.(day, rules.open + Math.floor((y / hourHeight) * (60 / rules.step)) * rules.step);
  };

  return (
    <div className="border-grid border">
      <div className="border-grid flex border-b pl-12">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            aria-pressed={day === activeDay}
            aria-label={formatDay(day, { month: 'long', day: 'numeric', weekday: 'long' })}
            onClick={() => onDayChange(day)}
            className={cn(
              'border-grid focus-visible:ring-ring min-w-0 flex-1 items-baseline justify-center gap-1.5 border-l py-1.5 text-center text-sm outline-none focus-visible:ring-2 xl:flex',
              day === activeDay && 'bg-secondary',
            )}
          >
            <span className="block font-bold">
              <span className="lg:hidden">{formatDay(day, { weekday: 'short' })}</span>
              <span className="hidden capitalize lg:inline">{formatDay(day, { weekday: 'long' })}</span>
            </span>
            <span
              className={cn(
                'text-[0.65rem] whitespace-nowrap tabular-nums sm:text-sm',
                day === today() && 'bg-primary rounded-[4px] font-bold text-white sm:px-1.5',
              )}
            >
              {formatDay(day, { month: 'numeric', day: 'numeric' })}
            </span>
          </button>
        ))}
      </div>

      <div ref={grid} className="relative flex" style={{ height: topOf(rules.close) }}>
        <div className="w-12 shrink-0" />
        {days.map((day) => {
          const bookable = isBookable(day, rules);
          return (
            <div
              key={day}
              data-day={day}
              // Only a shortcut for the mouse, the form below can do the same from the keyboard.
              onClick={bookable && onPick ? pick(day) : undefined}
              className={cn(
                'border-grid relative flex-1 border-l',
                bookable ? 'bg-white' : 'bg-neutral-100',
                bookable && onPick && 'cursor-pointer',
                day !== activeDay && 'max-md:hidden',
              )}
            >
              {selection?.day === day && (
                <div
                  className="border-primary pointer-events-none bg-white absolute inset-x-0.5 z-10 grid place-items-center rounded-sm border-2 border-dashed text-xs font-semibold"
                  style={place(selection.start, selection.end)}
                >
                  {selection.end - selection.start >= 60 && 'Kijelölve'}
                </div>
              )}
              {taken
                .filter((slot) => slot.day === day)
                .map((slot) => (
                  <Taken key={slot.start} slot={slot} place={place(slot.start, slot.end)} onOpen={onOpen} />
                ))}
            </div>
          );
        })}
        {/* The lines run through all the days, under the bookings. */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {hours.map((minutes) => (
            <div
              key={minutes}
              className="border-grid absolute inset-x-0 not-first:border-t"
              style={{ top: topOf(minutes), height: hourHeight }}
            >
              <span className="absolute top-0.5 left-0 w-12 pr-1.5 text-right text-xs font-medium tabular-nums">
                {formatMinutes(minutes)}
              </span>
              <div className="border-grid absolute top-1/2 right-0 left-12 border-t border-dotted" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface TakenProps {
  slot: TakenSlot;
  place: { top: number; height: number };
  onOpen: Props['onOpen'];
}

const TITLE_LINE = 18;
/** From this height the title has its own line under the time. */
const TWO_LINES = 38;

function Taken({ slot, place, onOpen }: TakenProps) {
  const { title, own, reservationId, user } = slot.source;
  const time = `${formatMinutes(slot.start)}–${formatMinutes(slot.end)}`;
  const owner = user && !own && place.height >= 58 ? user.displayName : null;
  // As many lines as fit under the time, so no line is cut in half.
  const lines = Math.max(1, Math.floor((place.height - (owner ? 40 : 22)) / TITLE_LINE));
  const className = cn(
    'absolute inset-x-0.5 z-10 flex flex-col overflow-hidden rounded-sm px-1.5 text-left inset-ring',
    place.height < TWO_LINES ? 'justify-center rounded-[4px]' : 'py-0.5',
    own ? 'bg-booking-own inset-ring-booking-own-line' : 'bg-booking inset-ring-booking-line',
  );
  const content =
    place.height < TWO_LINES ? (
      <span className="truncate" style={{ fontSize: Math.min(12, place.height - 1.5), lineHeight: 1.1 }}>
        {time} <span className="font-semibold">{title}</span>
      </span>
    ) : (
      <>
        <span className="shrink-0 truncate text-xs">{time}</span>
        <span
          className="line-clamp-1 shrink-0 text-sm font-semibold break-words"
          style={{ WebkitLineClamp: lines, lineHeight: `${TITLE_LINE}px` }}
        >
          {title}
        </span>
        {owner && <span className="shrink-0 truncate text-xs">{owner}</span>}
      </>
    );

  if (!reservationId) {
    return (
      <div
        title={`${title}, ${time}`}
        className={cn(className, 'cursor-default')}
        style={place}
        onClick={(event) => event.stopPropagation()}
      >
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      title={`${title}, ${time}`}
      aria-label={`${own ? 'Saját foglalás' : 'Foglalás'}: ${title}${user ? `, ${user.displayName}` : ''}, ${formatDay(slot.day)}, ${time}`}
      className={cn(className, 'focus-visible:ring-ring ring-offset-1 outline-none hover:brightness-95 focus-visible:ring-2')}
      style={place}
      onClick={(event) => {
        event.stopPropagation();
        onOpen(slot);
      }}
    >
      {content}
    </button>
  );
}
