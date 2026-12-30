import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { SaveFaq } from '@/api/types';

export const faqQuery = queryOptions({ queryKey: ['faq'], queryFn: () => unwrap(api.GET('/api/faq')) });

export const useFaq = () => useQuery(faqQuery);

/** Creates the question, or changes it if it has an id. */
export const useSaveFaq = () =>
  useMutation({
    mutationFn: ({ id, ...body }: SaveFaq & { id?: string }) =>
      id
        ? unwrap(api.PUT('/api/faq/{faqId}', { params: { path: { faqId: id } }, body }))
        : unwrap(api.POST('/api/faq', { body })),
    meta: { success: 'A kérdést elmentettük.', inlineError: true },
  });

export const useDeleteFaq = () =>
  useMutation({
    mutationFn: (faqId: string) => api.DELETE('/api/faq/{faqId}', { params: { path: { faqId } } }),
    meta: { success: 'A kérdést töröltük.' },
  });

export const useReorderFaq = () =>
  useMutation({ mutationFn: (ids: string[]) => unwrap(api.PUT('/api/faq/order', { body: { ids } })) });
