import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ItemHistory } from '@/features/nodes/components/item-history';
import { ItemLocationTrail } from '@/features/nodes/components/item-location-trail';
import { ItemPrimaryActions } from '@/features/nodes/components/item-primary-actions';
import { ItemQuickAdd, type ItemQuickAddAction } from '@/features/nodes/components/item-quick-add';
import { ItemRow } from '@/features/nodes/components/item-row';
import { nodeRowSubtitle } from '@/features/nodes/services/environment';
import type { ItemDetailsState } from '@/features/nodes/hooks/use-item-details';
import type { Node } from '@/features/nodes/types/node.types';
import { NodeLoanSection } from '@/features/loans/components/node-loan-section';
import { openPhotoCatalog } from '@/features/photo-catalog/services/open-photo-catalog';
import { NodePropertiesSection } from '@/features/properties/components/node-properties-section';
import { useNodePropertiesQuery } from '@/features/properties/hooks/use-node-properties';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { useActiveNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { ListDivider } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';

export function ItemDetailsBody({
  children,
  environmentTitle,
  history,
  location,
  node,
  note,
  nodeMenu,
  openMovePicker,
  remindRequest,
  requestReminder,
}: ItemDetailsState) {
  const { t } = useTranslation(['nodes', 'common']);
  const quickAddActions = useQuickAddActions(node, requestReminder);

  return (
    <View className="-mt-7 gap-8 rounded-t-3xl bg-background px-6 pb-8 pt-6">
      <View className="gap-3.5">
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-4xl leading-8.5 tracking-tight text-foreground"
          numberOfLines={3}>
          {node.title}
        </Text>

        <ItemLocationTrail location={location} />

        {note.length > 0 ? (
          <View className="flex-row items-start gap-2.5">
            <AppIcon colorClassName="accent-muted-foreground" name="text" size={18} />
            <Text className="min-w-0 flex-1 font-sans text-subhead leading-5.5 text-muted-foreground">
              {note}
            </Text>
          </View>
        ) : null}

        <ItemPrimaryActions nodeId={node.id} onMove={openMovePicker} />
      </View>

      <NodePropertiesSection nodeId={node.id} />

      {node.childrenCount > 0 ? (
        <View className="gap-2.5">
          <SectionTitle
            actionLabel={t('nodes:itemDetails.add')}
            title={t('nodes:itemDetails.insideTitle')}
            variant="overline"
            onAction={() => addInside(node.id)}
          />
          <Card variant="outlined">
            {children.map((child, index) => (
              <View key={child.id}>
                {index > 0 ? <ListDivider /> : null}
                <ItemRow
                  node={child}
                  showDate={false}
                  subtitle={nodeRowSubtitle(child)}
                  menu={nodeMenu(child)}
                  href={`/nodes/${child.id}`}
                />
              </View>
            ))}
          </Card>
        </View>
      ) : null}

      <NodeRemindersSection
        contextLabel={environmentTitle ?? undefined}
        nodeId={node.id}
        nodeTitle={node.title}
        openRequest={remindRequest}
      />

      <NodeLoanSection nodeId={node.id} />

      <ItemQuickAdd actions={quickAddActions} />

      <ItemHistory
        createdAt={node.createdAt}
        currentParentTitle={environmentTitle}
        history={history}
      />
    </View>
  );
}

function useQuickAddActions(node: Node, requestReminder: () => void): ItemQuickAddAction[] {
  const { t } = useTranslation(['nodes', 'catalog', 'properties', 'reminders']);
  const propertiesQuery = useNodePropertiesQuery(node.id);
  const remindersQuery = useActiveNodeRemindersQuery(node.id);
  const actions: ItemQuickAddAction[] = [];

  if (propertiesQuery.data?.length === 0) {
    actions.push({
      key: 'details',
      icon: 'etiqueta',
      label: t('nodes:itemDetails.quickDetails'),
      accessibilityLabel: t('properties:section.addDetail'),
      onPress: () => router.push({ pathname: '/properties', params: { nodeId: node.id } }),
    });
  }

  if (node.childrenCount === 0) {
    actions.push({
      key: 'inside',
      icon: 'caixa-aberta',
      label: t('nodes:itemDetails.quickInside'),
      accessibilityLabel: t('nodes:itemDetails.addInsideLabel', { title: node.title }),
      onPress: () => addInside(node.id),
    });
  }

  actions.push({
    key: 'photo',
    icon: 'camera',
    label: t('catalog:quickAction'),
    accessibilityLabel: t('catalog:entry'),
    onPress: () => openPhotoCatalog({ id: node.id, title: node.title, parentId: node.parentId }),
  });

  if (remindersQuery.data?.length === 0) {
    actions.push({
      key: 'reminder',
      icon: 'lembrete',
      label: t('nodes:itemDetails.quickReminder'),
      accessibilityLabel: t('reminders:node.add'),
      onPress: requestReminder,
    });
  }

  return actions;
}

function addInside(nodeId: string): void {
  router.push({ pathname: '/nodes/create', params: { parentId: nodeId } });
}
