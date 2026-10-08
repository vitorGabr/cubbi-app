import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ItemHistory } from '@/features/nodes/components/item-history';
import { ItemQuickAdd, type ItemQuickAddAction } from '@/features/nodes/components/item-quick-add';
import { ItemRow } from '@/features/nodes/components/item-row';
import type { ItemDetailsState } from '@/features/nodes/hooks/use-item-details';
import { environmentIconOf, nodeRowSubtitle } from '@/features/nodes/services/environment';
import { itemIconOf } from '@/features/nodes/services/item-icon';
import { trailLabel } from '@/features/nodes/services/location-trail';
import type { Node } from '@/features/nodes/types/node.types';
import { NodeLoanSection } from '@/features/loans/components/node-loan-section';
import { openPhotoCatalog } from '@/features/photo-catalog/services/open-photo-catalog';
import { NodePropertiesSection } from '@/features/properties/components/node-properties-section';
import { useNodePropertiesQuery } from '@/features/properties/hooks/use-node-properties';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { useActiveNodeRemindersQuery } from '@/features/reminders/hooks/use-reminder-query';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import type { Icon3DName } from '@/shared/components/ui/icon-3d/icon-3d.catalog';
import { ListDivider } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';

export function ItemDetailsBody({
  children,
  environment,
  environmentTitle,
  history,
  inlineNote,
  location,
  node,
  note,
  nodeMenu,
  remindRequest,
  requestReminder,
}: ItemDetailsState) {
  const { t } = useTranslation(['nodes', 'common']);
  const quickAddActions = useQuickAddActions(node, requestReminder);
  const pathAbove = trailLabel(location.slice(0, -1));
  const parentId = node.parentId;

  return (
    <View className="-mt-7 gap-7 rounded-t-3xl bg-card px-5 pb-8 pt-7 shadow-sheet">
      <View className="gap-4">
        <Text
          className="font-sans-extrabold text-4xl leading-9 tracking-tighter text-foreground"
          numberOfLines={3}>
          {node.title}
        </Text>

        <Card
          accessibilityLabel={
            environmentTitle
              ? t('nodes:itemDetails.inEnvironment', {
                  title: trailLabel(location) || environmentTitle,
                })
              : t('nodes:itemDetails.noEnvironment')
          }
          className="flex-row items-center gap-3.5 p-3.5"
          variant="accent"
          onPress={parentId ? () => openPlace(parentId, location.length) : undefined}>
          <View className="h-16 w-16 items-center justify-center rounded-lg bg-card">
            <Icon3D name={placeIconOf(environment, location.length)} size={46} />
          </View>
          <View className="min-w-0 flex-1">
            <Text
              className="font-sans-bold text-xs uppercase tracking-wide text-accent-foreground"
              numberOfLines={1}>
              {pathAbove
                ? t('nodes:itemDetails.inPathLabel', { path: pathAbove })
                : t('nodes:itemDetails.inLabel')}
            </Text>
            <Text
              className="mt-0.5 font-sans-extrabold text-xl tracking-snug text-foreground"
              numberOfLines={1}>
              {environmentTitle ?? t('nodes:itemDetails.noEnvironment')}
            </Text>
            {inlineNote ? (
              <View className="mt-1 flex-row items-center gap-1">
                <AppIcon colorClassName="accent-accent-foreground" name="location" size={14} />
                <Text
                  className="min-w-0 flex-1 font-sans-semibold text-footnote text-accent-foreground"
                  numberOfLines={1}>
                  {note}
                </Text>
              </View>
            ) : null}
          </View>
          {parentId ? (
            <View className="h-8 w-8 items-center justify-center rounded-full bg-card">
              <AppIcon colorClassName="accent-accent-foreground" name="chevron-right" size={16} />
            </View>
          ) : null}
        </Card>

        {note.length > 0 && !inlineNote ? (
          <Card className="flex-row items-start gap-3 px-4 py-3.5" variant="filled">
            <Icon3D name="bloco-de-notas" size={28} />
            <Text className="min-w-0 flex-1 font-sans text-subhead leading-5.5 text-foreground">
              {note}
            </Text>
          </Card>
        ) : null}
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

function openPlace(parentId: string, depth: number): void {
  router.push(depth <= 1 ? `/environments/${parentId}` : `/nodes/${parentId}`);
}

function addInside(nodeId: string): void {
  router.push({ pathname: '/nodes/create', params: { parentId: nodeId } });
}

function placeIconOf(parent: Node | undefined, depth: number): Icon3DName {
  if (!parent) {
    return 'caixa-aberta';
  }

  return depth <= 1 ? environmentIconOf(parent) : itemIconOf(parent);
}
