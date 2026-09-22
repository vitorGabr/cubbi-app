import { queryOptions, useQuery } from '@tanstack/react-query';

import { insightsKeys } from '@/features/insights/hooks/insights.keys';
import { getInsights } from '@/features/insights/services/apis/get-insights';

export function insightsQueryOptions() {
  return queryOptions({
    queryKey: insightsKeys.all,
    queryFn: getInsights,
    staleTime: 60_000,
  });
}

export function useInsightsQuery() {
  return useQuery(insightsQueryOptions());
}
