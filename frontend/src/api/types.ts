import type { components } from './schema';

type Schemas = components['schemas'];

export type User = Schemas['CurrentUserDto'];
export type UserRole = User['roles'][number];
export type LoginProvider = User['provider'];
export type UserContact = Schemas['UserContactDto'];
export type ManagedUser = Schemas['ManagedUserDto'];
export type MockUser = Schemas['MockUserDto'];

export type Article = Schemas['ArticleDto'];
export type SaveArticle = Schemas['SaveArticleDto'];
export type Faq = Schemas['FaqDto'];
export type SaveFaq = Schemas['SaveFaqDto'];

export type Sport = Schemas['SportDto'];
export type Equipment = Schemas['EquipmentDto'];
export type SaveEquipment = Schemas['SaveEquipmentDto'];

export type Renting = Schemas['RentingDto'];
export type RentingStatus = Renting['status'];
export type ManagedRenting = Schemas['ManagedRentingDto'];
export type CreateRenting = Schemas['CreateRentingDto'];

export type Reservation = Schemas['ReservationDto'];
export type ReservationStatus = Reservation['status'];
export type ManagedReservation = Schemas['ManagedReservationDto'];
export type SaveReservation = Schemas['SaveReservationDto'];
export type GymCalendar = Schemas['GymCalendarDto'];
export type GymRules = Schemas['GymRulesDto'];
export type GymSlot = Schemas['GymSlotDto'];

export type EventLog = Schemas['EventLogDto'];
export type EventCategory = EventLog['category'];

export interface Page<T> {
  items: T[];
  /** Starts from zero. */
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
