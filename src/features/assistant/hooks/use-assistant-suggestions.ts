import { useTranslation } from 'react-i18next';

import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';

const RECENT_NODES_LIMIT = 100;
const SUGGESTION_LIMIT = 4;

export function useAssistantSuggestions(): string[] {
  const { t } = useTranslation(['assistant']);
  const roots = useRootNodesQuery().data ?? [];
  const recentNodes = useRecentNodesQuery(RECENT_NODES_LIMIT).data ?? [];
  const recentItem = recentNodes.find((node) => !isEnvironment(node));
  const [firstPlace, secondPlace] = [
    ...new Set(roots.map((node) => node.title.trim()).filter(Boolean)),
  ];

  return [
    recentItem ? t('assistant:suggestions.whereIs', { item: recentItem.title }) : undefined,
    firstPlace ? t('assistant:suggestions.whatsIn', { place: firstPlace }) : undefined,
    t('assistant:suggestions.documents'),
    secondPlace ? t('assistant:suggestions.organize', { place: secondPlace }) : undefined,
    t('assistant:suggestions.tips'),
  ]
    .filter((suggestion) => suggestion !== undefined)
    .slice(0, SUGGESTION_LIMIT);
}
