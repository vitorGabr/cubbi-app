import type { UIMessage } from 'ai';
import type { NodePathItem } from '@/features/nodes/types/node.types';
import type { BibiPose } from '@/shared/components/ui/art';

export type AssistantReference = { id: string; title: string; path: NodePathItem[] };
export type AssistantStatus = 'thinking' | 'searching' | 'answering' | 'finished';
export type AssistantUIMessage = UIMessage<
  unknown,
  { status: AssistantStatus; reference: AssistantReference }
>;
export type BibiReaction = Extract<BibiPose, 'comemorando' | 'surpresa'>;
