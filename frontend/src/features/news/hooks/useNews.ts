import { keepPreviousData, queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { SaveArticle } from '@/api/types';

export const ADMIN_NEWS_SIZE = 20;

export const newsQuery = (page: number, size = 10) =>
  queryOptions({
    queryKey: ['news', { page, size }],
    queryFn: () => unwrap(api.GET('/api/news', { params: { query: { page, size } } })),
    placeholderData: keepPreviousData,
  });

export const useNews = (...args: Parameters<typeof newsQuery>) => useQuery(newsQuery(...args));

/** Creates the article, or changes it if it has an id. */
export const useSaveArticle = () =>
  useMutation({
    mutationFn: ({ id, ...body }: SaveArticle & { id?: string }) =>
      id
        ? unwrap(api.PUT('/api/news/{articleId}', { params: { path: { articleId: id } }, body }))
        : unwrap(api.POST('/api/news', { body })),
    meta: { success: 'A hírt elmentettük.', inlineError: true },
  });

export const useDeleteArticle = () =>
  useMutation({
    mutationFn: (articleId: string) => api.DELETE('/api/news/{articleId}', { params: { path: { articleId } } }),
    meta: { success: 'A hírt töröltük.' },
  });
