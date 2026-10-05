import {
  getApiAuthCookie,
  getApiSessionUserId,
  recoverApiSession,
} from '@/shared/services/api-auth-cookie';
import { ApiRequestError, isApiErrorResponse } from '@/shared/services/api-error';

export type AssistantFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export function createAssistantChatFetch(fetch: AssistantFetch): AssistantFetch {
  return async (input, init) => {
    const userId = getApiSessionUserId();
    assertSession(userId);

    let response = await send(fetch, input, init);
    if (response.status === 401 && (await recoverApiSession(userId))) {
      await response.body?.cancel();
      response = await send(fetch, input, init);
    }

    try {
      assertSession(userId);
    } catch (error) {
      await response.body?.cancel();
      throw error;
    }
    if (!response.ok) {
      throw await responseError(response);
    }
    return response;
  };
}

async function send(
  fetch: AssistantFetch,
  input: string | URL | Request,
  init: RequestInit | undefined,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  const cookie = await getApiAuthCookie();
  if (cookie) headers.set('Cookie', cookie);

  try {
    return await fetch(input, { ...init, headers, credentials: 'include' });
  } catch (error) {
    if (init?.signal?.aborted) throw error;
    throw new ApiRequestError({
      statusCode: 0,
      code: 'network-error',
      message: 'Unable to connect',
      cause: error,
    });
  }
}

function assertSession(userId: string | undefined): void {
  if (!userId || userId !== getApiSessionUserId()) {
    throw new ApiRequestError({
      statusCode: 401,
      code: 'unauthorized',
      message: 'The session changed',
    });
  }
}

async function responseError(response: Response): Promise<ApiRequestError> {
  const data: unknown = await response.json().catch(() => undefined);
  if (isApiErrorResponse(data)) {
    return new ApiRequestError(data);
  }
  return new ApiRequestError({
    statusCode: response.status,
    code: response.status === 401 ? 'unauthorized' : 'assistant-unavailable',
    message: 'The assistant is unavailable',
  });
}
