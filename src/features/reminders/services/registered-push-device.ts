import { deletePushDevice } from '@/features/reminders/services/apis';
import { createPushDeviceSession } from '@/features/reminders/services/push-device-session';
import {
  getRegisteredPushDevice,
  setRegisteredPushDevice,
} from '@/features/reminders/services/push-token-storage';

export const registeredPushDevice = createPushDeviceSession({
  read: getRegisteredPushDevice,
  write: setRegisteredPushDevice,
  remove: deletePushDevice,
});
