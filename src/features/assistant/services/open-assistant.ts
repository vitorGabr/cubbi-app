import { router } from 'expo-router';

export function openAssistant(prompt?: string): void {
  const question = prompt?.trim();
  router.push(
    question
      ? { pathname: '/assistant', params: { prompt: question, at: String(Date.now()) } }
      : '/assistant',
  );
}
