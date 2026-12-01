import { useQuery } from '@tanstack/react-query';

import { fetchReadiness } from '../api';
import { healthKeys } from '../keys';

export function useReadiness() {
  return useQuery({
    queryKey: healthKeys.readiness(),
    queryFn: ({ signal }) => fetchReadiness(signal),
  });
}
