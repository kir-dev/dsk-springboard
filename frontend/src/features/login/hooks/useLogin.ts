import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';
import type { MockUser } from '@/api/types';

export const loginOptionsQuery = queryOptions({ queryKey: ['login-options'], queryFn: () => unwrap(api.GET('/api/auth/options')) });

export const useLoginOptions = () => useQuery(loginOptionsQuery);

/** Test users exist only in local development. */
export const useMockUsers = () =>
  useQuery({ queryKey: ['mock-users'], queryFn: () => unwrap(api.GET('/api/auth/mock')) });

/** The current user is loaded again after it, like everything else. */
export const useMockLogin = () =>
  useMutation({ mutationFn: (key: MockUser['key']) => api.POST('/api/auth/mock', { body: { key } }) });
