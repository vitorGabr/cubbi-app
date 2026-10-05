import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CreateEnvironmentRow } from '@/features/nodes/components/create-environment-row';
import { EnvironmentQuickCreate } from '@/features/nodes/components/environment-quick-create';
import type { Node, NodePathItem } from '@/features/nodes/types/node.types';

type LocationCreateProps = {
  parent?: NodePathItem;
  onCreated: (node: Node) => void;
};

export function LocationCreate({ parent, onCreated }: LocationCreateProps) {
  const { t } = useTranslation(['nodes', 'common']);
  const [creating, setCreating] = useState(false);

  if (creating) {
    return (
      <View className="pt-2">
        <EnvironmentQuickCreate
          parent={parent}
          onCancel={() => setCreating(false)}
          onCreated={onCreated}
        />
      </View>
    );
  }

  return (
    <CreateEnvironmentRow
      hint={parent ? t('nodes:location.createInsideHint') : undefined}
      label={parent ? t('nodes:location.createInside', { title: parent.title }) : undefined}
      onPress={() => setCreating(true)}
    />
  );
}
