import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { type DayPeriod, dayPeriodOf } from '@/shared/lib/greeting';

export function useDayPeriod(): DayPeriod {
  const [period, setPeriod] = useState(() => dayPeriodOf(new Date()));

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setPeriod(dayPeriodOf(new Date()));
      }
    });
    return () => subscription.remove();
  }, []);

  return period;
}
