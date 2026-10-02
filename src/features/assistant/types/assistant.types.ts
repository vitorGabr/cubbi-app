import type { NodePathItem } from '@/features/nodes/types/node.types';

export type AssistantRole = 'user' | 'assistant';

export type AssistantTurn = {
  role: AssistantRole;
  content: string;
};

export type AssistantRequest = {
  message: string;
  history: AssistantTurn[];
};

export type AssistantReference = {
  id: string;
  title: string;
  path: NodePathItem[];
};

export type AssistantReply = {
  message: string;
  references: AssistantReference[];
};

export type AssistantMessage =
  | { id: string; kind: 'user'; text: string }
  | { id: string; kind: 'assistant'; text: string; references: AssistantReference[] }
  | { id: string; kind: 'error'; text: string; prompt: string };

export type BibiPose = 'oi' | 'neutro' | 'piscando' | 'ouvindo' | 'procurando' | 'achou' | 'alerta';

export type BibiReaction = 'achou' | 'alerta';
