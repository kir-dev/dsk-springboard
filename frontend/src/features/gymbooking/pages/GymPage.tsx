import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { loginPath } from '@/auth/returnPath';
import { useAuth } from '@/auth/useAuth';
import { PageLayout } from '@/components/PageLayout';
import { QueryView } from '@/components/states';
import { Button } from '@/components/ui/button';
import { useUrlState } from '@/hooks/useUrlState';
import { addDays, type Day, formatDay, mondayOf, now, toInstants } from '@/lib/time';
import { BookingForm } from '../components/BookingForm';
import { SlotDialog } from '../components/SlotDialog';
import { WeekCalendar } from '../components/WeekCalendar';
import { useBookGym, useGymCalendar } from '../hooks/useReservations';
import { isBookable, type Selection, selectionFrom, startOptions, type TakenSlot } from '../utils/slots';
import { weekOf } from '../utils/week';

export function GymPage() {
  const { user, hasRole } = useAuth();
  const url = useUrlState();
  const { firstDay, monday: asked } = weekOf(url.get('week'), hasRole('GYM_RENTER'));
  const calendar = useGymCalendar(asked);
  // Until the asked week arrives, the dates stay with the bookings they belong to.
  const monday = calendar.data?.from ?? asked;
  const days = Array.from({ length: 7 }, (_, index) => addDays(monday, index));

  const book = useBookGym();
  const [chosenDay, setChosenDay] = useState<Day>(firstDay);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [opened, setOpened] = useState<TakenSlot | null>(null);

  const showWeek = (day: Day) => {
    url.update({ week: day });
    setSelection(null);
  };
  const chooseDay = (day: Day) => {
    setChosenDay(day);
    setSelection(null);
  };

  return (
    <PageLayout
      title="Boxterem"
      compact
      // Beside the title, so the calendar gets as much of the window as possible.
      actions={
        <div className="flex items-center gap-4 max-sm:contents">
          <h2 className="font-bold tabular-nums max-sm:order-last max-sm:w-full sm:text-lg">
            {formatDay(monday, { year: 'numeric', month: 'long', day: 'numeric' })} –{' '}
            {formatDay(addDays(monday, 6), { month: 'long', day: 'numeric' })}
          </h2>
          <div className="flex gap-1.5 sm:gap-2">
            <Button variant="outline" aria-label="Aktuális hét" onClick={() => showWeek(mondayOf(firstDay))}>
              <span className="sm:hidden">Ma</span>
              <span className="max-sm:hidden">Aktuális hét</span>
            </Button>
            <Button variant="outline" size="icon" aria-label="Előző hét" onClick={() => showWeek(addDays(asked, -7))}>
              <ChevronLeft aria-hidden />
            </Button>
            <Button variant="outline" size="icon" aria-label="Következő hét" onClick={() => showWeek(addDays(asked, 7))}>
              <ChevronRight aria-hidden />
            </Button>
          </div>
        </div>
      }
    >
      <div className="panel p-3">
        <QueryView query={calendar}>
          {({ rules, taken }) => {
            const activeDay = days.includes(chosenDay)
              ? chosenDay
              : (days.find((day) => isBookable(day, rules)) ?? monday);
            return (
              <>
                <div aria-busy={calendar.isPlaceholderData}>
                  <WeekCalendar
                    days={days}
                    rules={rules}
                    taken={taken}
                    selection={selection}
                    activeDay={activeDay}
                    onDayChange={chooseDay}
                    onPick={
                      user
                        ? (day, minutes) => {
                            setChosenDay(day);
                            const free = startOptions(day, rules, taken, now()).includes(minutes);
                            setSelection(free ? selectionFrom(day, minutes, rules, taken) : null);
                          }
                        : undefined
                    }
                    onOpen={setOpened}
                  />
                </div>
                {user && (
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm [&_li]:flex [&_li]:items-center [&_li]:gap-2">
                    <li>
                      <span className="bg-booking-own inset-ring-booking-own-line size-4 rounded-sm inset-ring" aria-hidden />
                      Saját foglalás
                    </li>
                    <li>
                      <span className="bg-booking inset-ring-booking-line size-4 rounded-sm inset-ring" aria-hidden />
                      Más foglalása
                    </li>
                  </ul>
                )}
                <div className="bg-muted mt-3 rounded-lg p-4">
                  {user && (
                    <p className="mb-3 text-sm">
                      Válassz egy szabad időpontot. A foglalás azonnal érvényes, a kezdésig visszavonhatod.
                    </p>
                  )}
                  {user ? (
                    <BookingForm
                      days={days}
                      activeDay={activeDay}
                      rules={rules}
                      taken={taken}
                      selection={selection}
                      sending={book.isPending}
                      onDayChange={chooseDay}
                      onChange={setSelection}
                      onBook={(title, onBooked) =>
                        selection &&
                        book.mutate(
                          {
                            title,
                            ...toInstants({
                              start: { day: selection.day, minutes: selection.start },
                              end: { day: selection.day, minutes: selection.end },
                            }),
                          },
                          {
                            onSuccess: () => {
                              setSelection(null);
                              onBooked();
                            },
                          },
                        )
                      }
                    />
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm">Foglaláshoz be kell lépned.</p>
                      <Button asChild>
                        <Link to={loginPath(`/gym?week=${asked}`)}>Belépés a foglaláshoz</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </>
            );
          }}
        </QueryView>
      </div>
      {opened && <SlotDialog slot={opened} onClose={() => setOpened(null)} />}
    </PageLayout>
  );
}
