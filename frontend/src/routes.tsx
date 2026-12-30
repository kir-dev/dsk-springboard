import type { QueryClient } from '@tanstack/react-query';
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import type { User } from './api/types';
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
            { path: '*', Component: NotFoundPage },
          ],
        },
      ],
    },
  ];
}
