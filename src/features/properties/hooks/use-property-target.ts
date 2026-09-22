import { useNodeQuery } from '@/features/nodes/hooks/use-node-query';
import {
  useCreatePropertyMutation,
  useDeletePropertyMutation,
  useNodePropertiesQuery,
  useUpdatePropertyMutation,
} from '@/features/properties/hooks/use-node-properties';
import { usePropertyDrafts } from '@/features/properties/hooks/use-property-drafts';
import {
  removePropertyDraft,
  savePropertyDraft,
} from '@/features/properties/services/property-draft-session';
import type { NodeProperty, PropertyDraft } from '@/features/properties/types/property.types';
import { t } from '@/shared/i18n/translate';
import { getApiErrorMessage } from '@/shared/services/api-error';

export type PropertyTargetParams = {
  nodeId?: string;
  propertyId?: string;
  sessionId?: string;
  index?: string;
  title?: string;
};

export type PropertyTarget = {
  itemTitle: string;
  properties: readonly PropertyDraft[];
  editing?: PropertyDraft;
  pending: boolean;
  errorMessage?: string;
  submit: (draft: PropertyDraft, onDone: () => void) => void;
  remove?: (onDone: () => void) => void;
};

export function toPropertyDraft(property: NodeProperty): PropertyDraft {
  return { kind: property.kind, label: property.label ?? undefined, value: property.value };
}

export function usePropertyTarget(params: PropertyTargetParams): PropertyTarget {
  const nodeId = params.nodeId ?? '';
  const node = useNodeQuery(params.nodeId).data;
  const saved = useNodePropertiesQuery(nodeId, nodeId.length > 0).data ?? [];
  const drafts = usePropertyDrafts(params.sessionId);
  const createMutation = useCreatePropertyMutation(nodeId);
  const updateMutation = useUpdatePropertyMutation(nodeId);
  const deleteMutation = useDeletePropertyMutation(nodeId);

  if (params.sessionId) {
    const sessionId = params.sessionId;
    const index = params.index === undefined ? undefined : Number(params.index);

    return {
      itemTitle: params.title?.trim() || t('properties:target.newItem'),
      properties: drafts,
      editing: index === undefined ? undefined : drafts[index],
      pending: false,
      submit: (draft, onDone) => {
        savePropertyDraft(sessionId, draft, index);
        onDone();
      },
      remove:
        index === undefined
          ? undefined
          : (onDone) => {
              removePropertyDraft(sessionId, index);
              onDone();
            },
    };
  }

  const current = saved.find((property) => property.id === params.propertyId);
  const error = createMutation.error ?? updateMutation.error ?? deleteMutation.error;

  return {
    itemTitle: node?.title ?? '',
    properties: saved.map(toPropertyDraft),
    editing: current ? toPropertyDraft(current) : undefined,
    pending: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
    errorMessage: error ? getApiErrorMessage(error) : undefined,
    submit: (draft, onDone) => {
      if (current) {
        updateMutation.mutate(
          { propertyId: current.id, input: { label: draft.label, value: draft.value } },
          { onSuccess: onDone },
        );
        return;
      }
      createMutation.mutate(draft, { onSuccess: onDone });
    },
    remove: current
      ? (onDone) => deleteMutation.mutate(current.id, { onSuccess: onDone })
      : undefined,
  };
}
