import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import type { User, UserRole } from './api/types';
import { RequireAuth } from './auth/RequireAuth';
import { MANAGER_ROLES } from './auth/roles';
import { LoadingState } from './components/states';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './layout/NotFoundPage';
import { RouteErrorPage } from './layout/RouteErrorPage';
import * as data from './pageData';
import { createLoaders } from './routeLoaders';

type LoadPage = () => Promise<ComponentType>;

/** Filters and paging only change the search part. The pages follow that on their own. */
const onlyOnNewPage: RouteObject['shouldRevalidate'] = ({ currentUrl, nextUrl }) =>
  currentUrl.pathname !== nextUrl.pathname;

/** The code and the data of a page are loaded when somebody opens it. Until then the previous page stays visible. */
export function createRoutes(client: QueryClient): RouteObject[] {
  const loaders = createLoaders(client);

  const publicPage = (load: LoadPage, loadData?: data.LoadData<User | null>) => ({
    loader: loaders.publicPage(loadData),
    shouldRevalidate: onlyOnNewPage,
    lazy: { Component: load },
  });

  const protectedPage = (load: LoadPage, loadData?: data.LoadData<User>, roles?: UserRole[]) => ({
    loader: loaders.protectedPage(loadData, roles),
    shouldRevalidate: onlyOnNewPage,
    lazy: {
      Component: async () => {
        const Page = await load();
        return () => (
          <RequireAuth roles={roles}>
            <Page />
          </RequireAuth>
        );
      },
    },
  });

  return [
    {
      Component: AppLayout,
      HydrateFallback: LoadingState,
      loader: loaders.root,
      shouldRevalidate: () => false,
      children: [
        {
          // Keeps the header when a page crashes.
          ErrorBoundary: RouteErrorPage,
          children: [
            { index: true, ...publicPage(() => import('./features/news/pages/HomePage').then((m) => m.HomePage), data.homeData) },
            { path: 'faq', ...publicPage(() => import('./features/faq/pages/FaqPage').then((m) => m.FaqPage), data.faqData) },
            {
              path: 'login',
              ...publicPage(() => import('./features/login/pages/LoginPage').then((m) => m.LoginPage)),
              loader: loaders.login,
            },
            {
              path: 'equipment',
              ...publicPage(
                () => import('./features/equipment/pages/EquipmentPage').then((m) => m.EquipmentPage),
                data.equipmentData,
              ),
            },
            { path: 'gym', ...publicPage(() => import('./features/gymbooking/pages/GymPage').then((m) => m.GymPage), data.gymData) },
            {
              path: 'renting',
              ...protectedPage(
                () => import('./features/renting/pages/RentingPage').then((m) => m.RentingPage),
                data.rentingData,
              ),
            },
            {
              path: 'profile',
              ...protectedPage(
                () => import('./features/profile/pages/ProfilePage').then((m) => m.ProfilePage),
                data.profileData,
              ),
            },
            {
              path: 'admin',
              ...protectedPage(
                () => import('./features/admin/pages/AdminLayout').then((m) => m.AdminLayout),
                undefined,
                MANAGER_ROLES,
              ),
              children: [
                { index: true, loader: loaders.adminIndex, element: null },
                {
                  path: 'rentings',
                  ...protectedPage(
                    () => import('./features/admin/pages/RentingsPage').then((m) => m.RentingsPage),
                    data.adminRentingsData,
                    ['EQUIPMENT_RENTER'],
                  ),
                },
                {
                  path: 'equipment',
                  ...protectedPage(
                    () => import('./features/admin/pages/InventoryPage').then((m) => m.InventoryPage),
                    data.equipmentData,
                    ['EQUIPMENT_RENTER'],
                  ),
                },
                {
                  path: 'gym',
                  ...protectedPage(
                    () => import('./features/admin/pages/ReservationsPage').then((m) => m.ReservationsPage),
                    data.adminGymData,
                    ['GYM_RENTER'],
                  ),
                },
                {
                  path: 'news',
                  ...protectedPage(
                    () => import('./features/admin/pages/NewsEditorPage').then((m) => m.NewsEditorPage),
                    data.adminNewsData,
                    ['BLOGGER'],
                  ),
                },
                {
                  path: 'faq',
                  ...protectedPage(
                    () => import('./features/admin/pages/FaqEditorPage').then((m) => m.FaqEditorPage),
                    data.faqData,
                    ['ADMIN'],
                  ),
                },
                {
                  path: 'users',
                  ...protectedPage(
                    () => import('./features/admin/pages/UsersPage').then((m) => m.UsersPage),
                    data.adminUsersData,
                    ['ADMIN'],
                  ),
                },
                {
                  path: 'visitors',
                  ...protectedPage(
                    () => import('./features/admin/pages/VisitorsPage').then((m) => m.VisitorsPage),
                    data.adminVisitorsData,
                    ['ADMIN'],
                  ),
                },
              ],
            },
            { path: '*', Component: NotFoundPage },
          ],
        },
      ],
    },
  ];
}
