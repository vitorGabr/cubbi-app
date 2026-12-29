import { MMKV } from 'nitro-mmkv';

import { createPreferences } from './preferences';

export const store = new MMKV({ id: 'cubbi-poc' });
export const preferences = createPreferences(store);
