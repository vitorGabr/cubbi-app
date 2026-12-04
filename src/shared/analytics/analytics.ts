export type SignInMethod = 'email' | 'google' | 'apple';

export type ItemOrigin = 'manual' | 'photo';

export type InviteChannel = 'whatsapp' | 'share' | 'email' | 'copy' | 'qr';

export type ShareWhereChannel = 'whatsapp' | 'share' | 'copy' | 'house';

export type ReviewMoment = 'fifth_item' | 'bibi_found' | 'invite_accepted';

type EventProperties = {
  app_opened: undefined;
  onboarding_slide_viewed: { slide: string; index: number };
  onboarding_completed: undefined;
  sign_in_started: { method: SignInMethod };
  sign_in_completed: { method: SignInMethod };
  first_item_created: { origin: ItemOrigin };
  item_created: { origin: ItemOrigin };
  photo_add_used: undefined;
  bibi_question_asked: undefined;
  reminder_created: undefined;
  loan_created: undefined;
  invite_sent: { channel: InviteChannel };
  invite_accepted: undefined;
  share_where_sent: { channel: ShareWhereChannel };
  paywall_viewed: { reason?: string };
  purchase_started: { packageId: string };
  purchase_completed: { packageId: string };
  review_prompt_shown: { moment: ReviewMoment };
};

export type AnalyticsEventName = keyof EventProperties;

export type AnalyticsProperties = Record<string, string | number | boolean>;

type AnalyticsClient = {
  capture: (event: string, properties?: AnalyticsProperties) => void;
  identify: (distinctId: string, properties?: AnalyticsProperties) => void;
  reset: () => void;
};

type QueuedEvent =
  | { kind: 'capture'; name: string; properties?: AnalyticsProperties }
  | { kind: 'identify'; distinctId: string; properties?: AnalyticsProperties }
  | { kind: 'reset' };

const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';
const MAX_QUEUE = 50;

let client: AnalyticsClient | null = null;
let buffering = false;
let started = false;
let opened = false;
let pendingSignIn: SignInMethod | null = null;
const queue: QueuedEvent[] = [];

export function startAnalytics(): void {
  if (started) return;
  started = true;

  const key = publicEnv('EXPO_PUBLIC_POSTHOG_KEY');
  if (!key) return;

  bufferAnalyticsUntilReady();
  const host = publicEnv('EXPO_PUBLIC_POSTHOG_HOST') ?? DEFAULT_POSTHOG_HOST;

  void import('posthog-react-native')
    .then((mod) => {
      bindAnalyticsClient(
        new mod.default(key, {
          host,
          captureAppLifecycleEvents: false,
          disableSurveys: true,
          preloadFeatureFlags: false,
        }),
      );
    })
    .catch(() => {
      buffering = false;
      queue.length = 0;
    });
}

export function trackAppOpen(): void {
  if (opened) return;
  opened = true;
  startAnalytics();
  track('app_opened');
}

export function track<Name extends AnalyticsEventName>(
  name: Name,
  ...args: EventProperties[Name] extends undefined ? [] : [properties: EventProperties[Name]]
): void {
  enqueue({ kind: 'capture', name, properties: sanitize(args[0]) });
}

export function identify(distinctId: string, properties?: AnalyticsProperties): void {
  if (distinctId.trim() === '') return;
  enqueue({ kind: 'identify', distinctId, properties });
}

export function resetAnalytics(): void {
  pendingSignIn = null;
  enqueue({ kind: 'reset' });
}

export function markSignInStarted(method: SignInMethod): void {
  pendingSignIn = method;
  track('sign_in_started', { method });
}

export function completeSignInIfPending(): void {
  if (!pendingSignIn) return;
  const method = pendingSignIn;
  pendingSignIn = null;
  track('sign_in_completed', { method });
}

export function clearPendingSignIn(): void {
  pendingSignIn = null;
}

export function bufferAnalyticsUntilReady(): void {
  buffering = true;
}

export function bindAnalyticsClient(next: AnalyticsClient | null): void {
  client = next;
  if (!next) return;

  buffering = false;
  const pending = queue.splice(0, queue.length);
  for (const event of pending) deliver(next, event);
}

export function resetAnalyticsForTests(): void {
  client = null;
  buffering = false;
  started = false;
  opened = false;
  pendingSignIn = null;
  queue.length = 0;
}

function enqueue(event: QueuedEvent): void {
  if (client) {
    deliver(client, event);
    return;
  }

  if (!buffering) return;
  if (queue.length >= MAX_QUEUE) queue.shift();
  queue.push(event);
}

function deliver(target: AnalyticsClient, event: QueuedEvent): void {
  if (event.kind === 'capture') target.capture(event.name, event.properties);
  else if (event.kind === 'identify') target.identify(event.distinctId, event.properties);
  else target.reset();
}

function sanitize(properties: object | undefined): AnalyticsProperties | undefined {
  if (!properties) return undefined;

  const result: AnalyticsProperties = {};
  for (const [key, value] of Object.entries(properties)) {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      result[key] = value;
    }
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

function publicEnv(
  name: 'EXPO_PUBLIC_POSTHOG_KEY' | 'EXPO_PUBLIC_POSTHOG_HOST',
): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}
