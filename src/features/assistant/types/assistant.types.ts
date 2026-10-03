import type { UIMessage } from 'ai';
import type { NodePathItem } from '@/features/nodes/types/node.types';

export type AssistantReference = { id: string; title: string; path: NodePathItem[] };
export type AssistantIntent =
  | 'find-item'
  | 'list-contents'
  | 'count-items'
  | 'inventory-info'
  | 'organization-advice'
  | 'small-talk'
  | 'out-of-scope';
export type AssistantStatus = 'thinking' | 'searching' | 'answering' | 'finished';
export type AssistantContext = { intent: AssistantIntent; query: string; nodeId?: string };
export type AssistantUIMessage = UIMessage<
  unknown,
  { status: AssistantStatus; reference: AssistantReference; context: AssistantContext }
>;
export type BibiPose = 'oi' | 'neutro' | 'piscando' | 'ouvindo' | 'procurando' | 'achou' | 'alerta';
export type BibiReaction = 'achou' | 'alerta';
