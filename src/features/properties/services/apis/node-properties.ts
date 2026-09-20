import type {
  NodeProperty,
  PropertyDraft,
  PropertyInput,
} from '@/features/properties/types/property.types';
import { apiClient } from '@/shared/services/api-client';

export async function getNodeProperties(nodeId: string): Promise<NodeProperty[]> {
  const response = await apiClient.get<NodeProperty[]>(`/nodes/${nodeId}/properties`);
  return response.data;
}

export async function createNodeProperty(
  nodeId: string,
  input: PropertyDraft,
): Promise<NodeProperty> {
  const response = await apiClient.post<NodeProperty>(`/nodes/${nodeId}/properties`, input);
  return response.data;
}

export async function updateNodeProperty(
  nodeId: string,
  propertyId: string,
  input: PropertyInput,
): Promise<NodeProperty> {
  const response = await apiClient.patch<NodeProperty>(
    `/nodes/${nodeId}/properties/${propertyId}`,
    input,
  );
  return response.data;
}

export async function deleteNodeProperty(nodeId: string, propertyId: string): Promise<void> {
  await apiClient.delete(`/nodes/${nodeId}/properties/${propertyId}`);
}
