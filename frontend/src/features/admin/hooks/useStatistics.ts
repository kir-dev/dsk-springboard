import { queryOptions, useQuery } from '@tanstack/react-query';
import { api, unwrap } from '@/api/client';

export const statisticsQuery = queryOptions({
  queryKey: ['statistics'],
  queryFn: () => unwrap(api.GET('/api/admin/statistics')),
});

export const useStatistics = () => useQuery(statisticsQuery);
