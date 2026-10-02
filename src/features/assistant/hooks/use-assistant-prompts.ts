import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { searchingPlaces } from '@/features/assistant/services/assistant-conversation';
import { useRecentNodesQuery, useRootNodesQuery } from '@/features/nodes/hooks/use-node-query';
import { isEnvironment } from '@/features/nodes/services/environment';

const RECENT_NODES_LIMIT = 100;
const SUGGESTION_LIMIT = 4;
const PLACE_ROTATION_MS = 900;

export function useAssistantSuggestions(): string[] {
  const { t } = useTranslation(['assistant']);
  const places = useEnvironmentTitles();
  const recentItem = (useRecentNodesQuery(RECENT_NODES_LIMIT).data ?? []).find(
    (node) => !isEnvironment(node),
  );
  const [firstPlace, secondPlace] = places;

  return [
    recentItem ? t('assistant:suggestions.whereIs', { item: recentItem.title }) : null,
    firstPlace ? t('assistant:suggestions.whatsIn', { place: firstPlace }) : null,
    t('assistant:suggestions.documents'),
    secondPlace ? t('assistant:suggestions.organize', { place: secondPlace }) : null,
    t('assistant:suggestions.tips'),
  ]
    .filter((suggestion): suggestion is string => suggestion !== null)
    .slice(0, SUGGESTION_LIMIT);
}

export function useSearchingLabel(active: boolean): string {
  const { t } = useTranslation(['assistant']);
  const places = useEnvironmentTitles();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }
    const interval = setInterval(() => setStep((current) => current + 1), PLACE_ROTATION_MS);
    return () => clearInterval(interval);
  }, [active]);

  if (places.length === 0) {
    return t('assistant:searchingInventory');
  }
  return t('assistant:searchingIn', { place: places[step % places.length] });
}

function useEnvironmentTitles(): string[] {
  const roots = useRootNodesQuery().data ?? [];
  return searchingPlaces(roots.map((node) => node.title));
}
