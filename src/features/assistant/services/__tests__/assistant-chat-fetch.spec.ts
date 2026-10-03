import { beforeEach, describe, expect, it, mock } from 'bun:test';
import {
  createAssistantChatFetch,
  type AssistantFetch,
} from '@/features/assistant/services/apis/assistant-chat-fetch';
import {
  registerApiCookieProvider,
  registerApiSessionRecovery,
  registerApiSessionUserProvider,
} from '@/shared/services/api-auth-cookie';
import { ApiRequestError } from '@/shared/services/api-error';

const URL = 'https://api.example/assistant/chat';

let owner: string | undefined;
let cookie: string;
let recover: ReturnType<typeof mock<() => Promise<string | undefined>>>;

beforeEach(() => {
  owner = 'owner';
  cookie = 'session=original';
  recover = mock(async () => {
    cookie = 'session=renewed';
    return owner;
  });
  registerApiSessionUserProvider(() => owner);
  registerApiCookieProvider(async () => cookie);
  registerApiSessionRecovery(() => recover());
});

const rateLimitedFetch: AssistantFetch = async () =>
  Response.json(
    {
      statusCode: 429,
      code: 'assistant-rate-limited',
      message: 'Too many requests',
      path: '/assistant/chat',
      timestamp: '2026-10-02T00:00:00Z',
    },
    { status: 429 },
  );

const offlineFetch: AssistantFetch = async () => {
  throw new TypeError('Network request failed');
};

async function captureError(request: Promise<unknown>): Promise<ApiRequestError> {
  try {
    await request;
  } catch (error) {
    if (error instanceof ApiRequestError) return error;
    throw error;
  }
  throw new Error('Expected an API error');
}

describe('createAssistantChatFetch', () => {
  it('forwards the session cookie without buffering a successful response', async () => {
    const response = new Response(new ReadableStream());
    const fetch = mock<AssistantFetch>(async () => response);
    expect(await createAssistantChatFetch(fetch)(URL, { method: 'POST' })).toBe(response);
    const init = fetch.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get('Cookie')).toBe('session=original');
    expect(init?.credentials).toBe('include');
    expect(response.bodyUsed).toBe(false);
  });

  it('recovers an expired session once and resends with the refreshed cookie', async () => {
    const cookies: (string | null)[] = [];
    const fetch: AssistantFetch = async (_input, init) => {
      cookies.push(new Headers(init?.headers).get('Cookie'));
      return cookies.length === 1 ? new Response('{}', { status: 401 }) : new Response('stream');
    };
    await createAssistantChatFetch(fetch)(URL);
    expect(cookies).toEqual(['session=original', 'session=renewed']);
    expect(recover).toHaveBeenCalledTimes(1);
  });

  it('does not deliver an answer to another account', async () => {
    const fetch = mock<AssistantFetch>(async () => new Response('{}', { status: 401 }));
    recover.mockImplementation(async () => {
      owner = 'different-owner';
      return owner;
    });
    expect((await captureError(createAssistantChatFetch(fetch)(URL))).code).toBe('unauthorized');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not send a question without a signed in account', async () => {
    owner = undefined;
    const fetch = mock<AssistantFetch>(async () => new Response('stream'));
    expect((await captureError(createAssistantChatFetch(fetch)(URL))).code).toBe('unauthorized');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('preserves structured API errors without recovering the session', async () => {
    expect((await captureError(createAssistantChatFetch(rateLimitedFetch)(URL))).code).toBe(
      'assistant-rate-limited',
    );
    expect(recover).not.toHaveBeenCalled();
  });

  it('reports a connection failure as a network error', async () => {
    expect((await captureError(createAssistantChatFetch(offlineFetch)(URL))).code).toBe(
      'network-error',
    );
  });

  it('keeps the original error of a cancelled request', async () => {
    const controller = new AbortController();
    const cancellation = new DOMException('Aborted', 'AbortError');
    const fetch: AssistantFetch = async () => {
      controller.abort();
      throw cancellation;
    };
    await expect(createAssistantChatFetch(fetch)(URL, { signal: controller.signal })).rejects.toBe(
      cancellation,
    );
  });
});
