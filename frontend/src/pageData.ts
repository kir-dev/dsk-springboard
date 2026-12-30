import type { QueryClient } from '@tanstack/react-query';
import type { User } from './api/types';
import { statisticsQuery } from './features/admin/hooks/useStatistics';
import { usersQuery } from './features/admin/hooks/useUsers';
import { userFilterOf, rentingFilterOf, reservationFilterOf } from './features/admin/utils/filters';
import { equipmentQuery, equipmentSearchQuery } from './features/equipment/hooks/useEquipment';
import { equipmentFilterOf } from './features/equipment/hooks/useEquipmentFilter';
import { sportsQuery } from './features/equipment/hooks/useSports';
import { eventLogQuery, NO_FILTER } from './features/eventlog/hooks/useEventLog';
import { faqQuery } from './features/faq/hooks/useFaq';
import { allReservationsQuery, gymCalendarQuery, ownReservationsQuery } from './features/gymbooking/hooks/useReservations';
import { weekOf } from './features/gymbooking/utils/week';
import { loginOptionsQuery } from './features/login/hooks/useLogin';
import { ADMIN_NEWS_SIZE, newsQuery } from './features/news/hooks/useNews';
import { readCart } from './features/renting/hooks/useCart';
import { allRentingsQuery, availabilityQuery, ownRentingsQuery } from './features/renting/hooks/useRentings';
import type { UrlValues } from './hooks/useUrlState';

interface Context<U> {
  client: QueryClient;
  url: UrlValues;
  user: U;
}

/** Starts the requests of a page. */
export type LoadData<U> = (context: Context<U>) => Promise<unknown>[];
type Public = LoadData<User | null>;
type Protected = LoadData<User>;

/*
 * What the pages show when they open. It is loaded before the page appears, so the previous page is replaced by a
 * finished one. The pages use the same queries, something missing from here would only appear a moment later.
 */

export const homeData: Public = ({ client, url }) => [client.prefetchQuery(newsQuery(url.page))];

export const faqData: Public = ({ client }) => [client.prefetchQuery(faqQuery)];

export const loginData: Public = ({ client }) => [client.prefetchQuery(loginOptionsQuery)];

export const equipmentData: Public = ({ client, url }) => [
  client.prefetchQuery(equipmentSearchQuery(equipmentFilterOf(url))),
  client.prefetchQuery(sportsQuery),
];

export const gymData: Public = ({ client, url, user }) => [
  client.prefetchQuery(gymCalendarQuery(weekOf(url.get('week'), user?.roles.includes('GYM_RENTER') ?? false).monday)),
];

export const rentingData: Protected = ({ client, url, user }) => {
  const { period, items } = readCart(user.id);
  const selected = url.get('equipment');
  const inCart = items.map((item) => item.equipmentId);
  return [
    client.prefetchQuery(equipmentSearchQuery(equipmentFilterOf(url), period)),
    client.prefetchQuery(sportsQuery),
    ...(selected ? [client.prefetchQuery(equipmentQuery(selected))] : []),
    ...(period ? [selected ? [selected] : [], inCart] : [])
      .filter((ids) => ids.length > 0)
      .map((ids) => client.prefetchQuery(availabilityQuery(ids, period))),
  ];
};

export const profileData: Protected = ({ client }) => [
  client.prefetchQuery(ownReservationsQuery(0)),
  client.prefetchQuery(ownRentingsQuery(0)),
  client.prefetchQuery(eventLogQuery(NO_FILTER, 0)),
];

export const adminRentingsData: Protected = ({ client, url }) => [
  client.prefetchQuery(allRentingsQuery(rentingFilterOf(url))),
];

export const adminGymData: Protected = ({ client, url }) => [
  client.prefetchQuery(allReservationsQuery(reservationFilterOf(url))),
];

export const adminNewsData: Protected = ({ client, url }) => [
  client.prefetchQuery(newsQuery(url.page, ADMIN_NEWS_SIZE)),
];

export const adminUsersData: Protected = ({ client, url }) => [client.prefetchQuery(usersQuery(userFilterOf(url)))];

export const adminVisitorsData: Protected = ({ client }) => [client.prefetchQuery(statisticsQuery)];
