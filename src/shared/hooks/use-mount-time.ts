import { useState } from 'react';

export function useMountTime(): Date {
  const [mountTime] = useState(() => new Date());
  return mountTime;
}
