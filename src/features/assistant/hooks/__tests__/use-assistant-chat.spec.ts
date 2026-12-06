import { transformSync } from '@babel/core';
import { afterAll, afterEach, describe, expect, it } from 'bun:test';
import { cleanup, renderHook, type RenderHookResult } from '@testing-library/react/pure';
import { act } from 'react';
import { Window } from 'happy-dom';

import type { useAssistantChat as AssistantChatHook } from '@/features/assistant/hooks/use-assistant-chat';
import { t } from '@/shared/i18n/translate';
import { ApiRequestError, getApiErrorMessage } from '@/shared/services/api-error';
import { rejections, streams } from './assistant-chat-transport.spec-support';

const testWindow = new Window();
const globals = {
  window: testWindow,
  document: testWindow.document,
  IS_REACT_ACT_ENVIRONMENT: true,
};
const originalGlobals = Object.getOwnPropertyDescriptors(globalThis);

afterEach(() => {
  cleanup();
  streams.length = 0;
});
afterAll(async () => {
  await testWindow.happyDOM.close();
  for (const key of Object.keys(globals)) {
    const descriptor = originalGlobals[key];
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

const TRANSPORT_MODULE = '@/features/assistant/services/apis/assistant-chat-transport';

async function loadCompiledHook(): Promise<typeof AssistantChatHook> {
  const path = new URL(import.meta.resolve('@/features/assistant/hooks/use-assistant-chat'));
  const transformed = transformSync(await Bun.file(path).text(), {
    filename: path.pathname,
    configFile: false,
    babelrc: false,
    plugins: [['babel-plugin-react-compiler', { target: '19' }]],
    presets: ['@babel/preset-typescript'],
  });
  if (!transformed?.code?.includes('react/compiler-runtime'))
    throw new Error('The hook was not compiled');
  const resolved = transformed.code.replace(
    /from (['"])([^'"]+)\1/g,
    (_match, _quote, specifier: string) =>
      'from ' +
      JSON.stringify(
        specifier === TRANSPORT_MODULE
          ? import.meta.resolve('./assistant-chat-transport.spec-support')
          : import.meta.resolve(specifier),
      ),
  );
  const module: { useAssistantChat: typeof AssistantChatHook } = await import(
    'data:text/javascript;base64,' + Buffer.from(resolved).toString('base64')
  );
  return module.useAssistantChat;
}

const useCompiledChat = await loadCompiledHook();
Object.assign(globalThis, globals);

async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error('The expected hook state was not reached');
    await Bun.sleep(1);
  }
}

async function mount() {
  let view: RenderHookResult<ReturnType<typeof AssistantChatHook>, unknown> | undefined;
  await act(async () => {
    view = renderHook(() => useCompiledChat());
  });
  return view!;
}

async function ask(view: Awaited<ReturnType<typeof mount>>, question: string) {
  const count = streams.length;
  await act(async () => {
    expect(view.result.current.send(question)).toBe(true);
    await until(() => streams.length === count + 1);
  });
  return streams.at(-1)!.controller;
}

async function settle(): Promise<void> {
  await act(async () => {
    await Bun.sleep(5);
  });
}

describe('useAssistantChat with React Compiler', () => {
  it('streams statuses, text and references into the conversation', async () => {
    const view = await mount();
    const controller = await ask(view, 'Where is my passport?');
    expect(view.result.current.showProcessing).toBe(true);

    controller.enqueue({ type: 'start', messageId: 'reply' });
    controller.enqueue({ type: 'data-status', data: 'searching', transient: true });
    controller.enqueue({ type: 'text-start', id: 'text' });
    controller.enqueue({ type: 'text-delta', id: 'text', delta: 'In the drawer.' });
    await settle();
    expect(view.result.current.processing).toBe('searching');
    expect(view.result.current.showProcessing).toBe(false);

    controller.enqueue({
      type: 'data-reference',
      data: { id: 'passport', title: 'Passport', path: [{ id: 'passport', title: 'Passport' }] },
    });
    controller.enqueue({ type: 'text-end', id: 'text' });
    controller.enqueue({ type: 'finish', finishReason: 'stop' });
    controller.close();
    await settle();

    expect(view.result.current.pending).toBe(false);
    expect(view.result.current.reaction).toBe('comemorando');
    expect(view.result.current.messages.map((message) => message.role)).toEqual([
      'user',
      'assistant',
    ]);
    view.unmount();
  });

  it('hides a partial answer after a failure and retries the same question', async () => {
    const view = await mount();
    const controller = await ask(view, 'Where is my passport?');
    controller.enqueue({ type: 'start', messageId: 'partial' });
    controller.enqueue({ type: 'text-start', id: 'text' });
    controller.enqueue({ type: 'text-delta', id: 'text', delta: 'Incomplete' });
    controller.enqueue({ type: 'error', errorText: 'Internal secret' });
    controller.close();
    await settle();

    expect(view.result.current.failure).toBe(t('errors:codes.assistant-unavailable'));
    expect(view.result.current.reaction).toBe('surpresa');
    expect(view.result.current.messages.map((message) => message.role)).toEqual(['user']);

    await act(async () => {
      view.result.current.retry();
      await until(() => streams.length === 2);
    });
    expect(view.result.current.failure).toBeNull();
    expect(streams[1]?.body.messages.map((message) => message.role)).toEqual(['user']);
    view.unmount();
  });

  it('treats a stream that closes before finishing as a failure', async () => {
    const view = await mount();
    const controller = await ask(view, 'Where is my passport?');
    controller.enqueue({ type: 'start', messageId: 'partial' });
    controller.enqueue({ type: 'text-start', id: 'text' });
    controller.enqueue({ type: 'text-delta', id: 'text', delta: 'Incomplete answer' });
    controller.close();
    await settle();

    expect(view.result.current.failure).toBe(t('errors:codes.assistant-unavailable'));
    expect(view.result.current.messages.map((message) => message.role)).toEqual(['user']);
    view.unmount();
  });

  it('leaves a failed question out of the next request', async () => {
    const view = await mount();
    const failed = await ask(view, 'First question');
    failed.enqueue({ type: 'error', errorText: 'Unavailable' });
    failed.close();
    await settle();

    await ask(view, 'Second question');
    expect(streams[1]?.body.messages).toHaveLength(1);
    expect(view.result.current.failure).toBeNull();
    view.unmount();
  });

  it('shows the API error when the request is rejected', async () => {
    const rateLimited = new ApiRequestError({
      statusCode: 429,
      code: 'assistant-rate-limited',
      message: 'Too many requests',
    });
    rejections.push(rateLimited);
    const view = await mount();
    await act(async () => {
      view.result.current.send('Where is my passport?');
    });
    await settle();
    expect(view.result.current.failure).toBe(getApiErrorMessage(rateLimited));
    view.unmount();
  });

  it('rejects blank and oversized questions before starting a request', async () => {
    const view = await mount();
    expect(view.result.current.send('   ')).toBe(false);
    expect(view.result.current.send('x'.repeat(1_001))).toBe(false);
    expect(streams).toEqual([]);
    view.unmount();
  });

  it('aborts the stream when the conversation unmounts', async () => {
    const view = await mount();
    await ask(view, 'Where is my passport?');
    await act(async () => {
      view.unmount();
    });
    expect(streams[0]?.signal?.aborted).toBe(true);
  });
});
