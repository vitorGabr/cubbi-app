import type { UIMessage } from 'ai';
import type { NodePathItem } from '@/features/nodes/types/node.types';

export type AssistantReference = { id: string; title: string; path: NodePathItem[] };
export type AssistantStatus = 'thinking' | 'searching' | 'answering' | 'finished';
export type AssistantUIMessage = UIMessage<
  unknown,
  { status: AssistantStatus; reference: AssistantReference }
>;
export type BibiPose = 'oi' | 'neutro' | 'piscando' | 'ouvindo' | 'procurando' | 'achou' | 'alerta';
export type BibiReaction = 'achou' | 'alerta';
