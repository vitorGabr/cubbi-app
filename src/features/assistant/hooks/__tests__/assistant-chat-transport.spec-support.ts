import { createUIMessageStreamResponse, DefaultChatTransport, type UIMessageChunk } from 'ai';

import type { AssistantUIMessage } from '@/features/assistant/types/assistant.types';

type ChunkController = ReadableStreamDefaultController<UIMessageChunk<AssistantUIMessage>>;

export const streams: {
  body: { messages: AssistantUIMessage[] };
  signal: AbortSignal | null | undefined;
  controller: ChunkController;
}[] = [];

export const rejections: Error[] = [];

export const assistantChatTransport = new DefaultChatTransport<AssistantUIMessage>({
  api: 'https://api.example/assistant/chat',
  fetch: (async (_input: unknown, init?: RequestInit) => {
    const rejection = rejections.shift();
    if (rejection) throw rejection;
    return createUIMessageStreamResponse({
      stream: new ReadableStream<UIMessageChunk<AssistantUIMessage>>({
        start(controller) {
          streams.push({ body: JSON.parse(String(init?.body)), signal: init?.signal, controller });
          init?.signal?.addEventListener('abort', () =>
            controller.error(new DOMException('Aborted', 'AbortError')),
          );
        },
      }),
    });
  }) as typeof fetch,
});
