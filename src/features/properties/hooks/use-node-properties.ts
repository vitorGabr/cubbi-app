import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { nodeKeys } from '@/features/nodes/hooks/node.keys';
import { refreshPropertyDependents } from '@/features/properties/hooks/refresh-property-dependents';
import {
  createNodeProperty,
  deleteNodeProperty,
  getNodeProperties,
  updateNodeProperty,
} from '@/features/properties/services/apis/node-properties';
import type {
  NodeProperty,
  PropertyDraft,
  PropertyInput,
} from '@/features/properties/types/property.types';

export function useNodePropertiesQuery(nodeId: string, enabled = true) {
  return useQuery({
    queryKey: nodeKeys.properties(nodeId),
    queryFn: () => getNodeProperties(nodeId),
    enabled,
  });
}

function usePropertiesCache(nodeId: string) {
  const queryClient = useQueryClient();
  const queryKey = nodeKeys.properties(nodeId);

  return {
    queryKey,
    queryClient,
    write: (update: (properties: NodeProperty[]) => NodeProperty[]) =>
      queryClient.setQueryData<NodeProperty[]>(queryKey, (current) => update(current ?? [])),
  };
}

export function useCreatePropertyMutation(nodeId: string) {
  const cache = usePropertiesCache(nodeId);

  return useMutation({
    mutationFn: (draft: PropertyDraft) => createNodeProperty(nodeId, draft),
    onSuccess: async (created) => {
      cache.write((properties) => [...properties, created]);
      await refreshPropertyDependents(cache.queryClient, nodeId, [created.kind]);
    },
  });
}

type UpdatePropertyVariables = { propertyId: string; input: PropertyInput };

export function useUpdatePropertyMutation(nodeId: string) {
  const cache = usePropertiesCache(nodeId);

  return useMutation({
    mutationFn: ({ propertyId, input }: UpdatePropertyVariables) =>
      updateNodeProperty(nodeId, propertyId, input),
    onMutate: async ({ propertyId, input }) => {
      await cache.queryClient.cancelQueries({ queryKey: cache.queryKey });
      const previous = cache.queryClient.getQueryData<NodeProperty[]>(cache.queryKey);

      cache.write((properties) =>
        properties.map((property) =>
          property.id === propertyId ? { ...property, value: input.value } : property,
        ),
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      cache.queryClient.setQueryData(cache.queryKey, context?.previous);
    },
    onSuccess: async (updated) => {
      cache.write((properties) =>
        properties.map((property) => (property.id === updated.id ? updated : property)),
      );
      await refreshPropertyDependents(cache.queryClient, nodeId, [updated.kind]);
    },
  });
}

export function useDeletePropertyMutation(nodeId: string) {
  const cache = usePropertiesCache(nodeId);

  return useMutation({
    mutationFn: (propertyId: string) => deleteNodeProperty(nodeId, propertyId),
    onSuccess: async (_result, propertyId) => {
      const removed = cache.queryClient
        .getQueryData<NodeProperty[]>(cache.queryKey)
        ?.find((property) => property.id === propertyId);

      cache.write((properties) => properties.filter((property) => property.id !== propertyId));
      await refreshPropertyDependents(cache.queryClient, nodeId, removed ? [removed.kind] : []);
    },
  });
}
