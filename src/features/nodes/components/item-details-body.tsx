import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { ItemHistory } from '@/features/nodes/components/item-history';
import { ItemRow } from '@/features/nodes/components/item-row';
import type { ItemDetailsState } from '@/features/nodes/hooks/use-item-details';
import { environmentIconOf } from '@/features/nodes/services/environment';
import { NodePropertiesSection } from '@/features/properties/components/node-properties-section';
import { NodeRemindersSection } from '@/features/reminders/components/node-reminders-section';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { Badge } from '@/shared/components/ui/badge';
import { Card } from '@/shared/components/ui/card';
import { Icon3D } from '@/shared/components/ui/icon-3d';
import { ListDivider } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';
import { formatShortRelativeDate } from '@/shared/lib/date';

export function ItemDetailsBody({
  children,
  environment,
  environmentTitle,
  history,
  inlineNote,
  node,
  note,
  nodeMenu,
  remindRequest,
}: ItemDetailsState) {
  const { t } = useTranslation(['nodes', 'common']);
  return (
    <View className="-mt-7 gap-4 rounded-t-3xl bg-card px-5 pb-6 pt-6">
      <View className="flex-row items-start justify-between gap-3">
        <Text
          className="min-w-0 flex-1 font-sans-extrabold text-4xl leading-8 tracking-tighter text-foreground"
          numberOfLines={3}>
          {node.title}
        </Text>
        <Badge
          className="mt-1"
          label={t('nodes:itemDetails.savedBadge', {
            relativeDate: formatShortRelativeDate(node.createdAt).toLowerCase(),
          })}
        />
      </View>

      <Card
        accessibilityLabel={
          environmentTitle
            ? t('nodes:itemDetails.inEnvironment', { title: environmentTitle })
            : t('nodes:itemDetails.noEnvironment')
        }
        className="flex-row items-center gap-3.5 px-4 py-3.5"
        variant="accent"
        onPress={node.parentId ? () => router.push(`/environments/${node.parentId}`) : undefined}>
        {environment ? (
          <Icon3D name={environmentIconOf(environment)} size={52} />
        ) : (
          <Icon3D name="caixa-aberta" size={52} />
        )}
        <View className="min-w-0 flex-1">
          <Text className="font-sans-bold text-xs uppercase tracking-wide text-primary">
            {t('nodes:itemDetails.inLabel')}
          </Text>
          <Text
            className="mt-0.5 font-sans-extrabold text-lg tracking-snug text-foreground"
            numberOfLines={1}>
            {environmentTitle ?? t('nodes:itemDetails.noEnvironment')}
          </Text>
          {inlineNote ? (
            <View className="mt-0.5 flex-row items-center gap-1">
              <Icon3D name="localizacao" size={16} />
              <Text
                className="min-w-0 flex-1 font-sans-semibold text-footnote text-primary"
                numberOfLines={1}>
                {note}
              </Text>
            </View>
          ) : null}
        </View>
        {node.parentId ? (
          <AppIcon colorClassName="accent-brand" name="chevron-right" size={16} />
        ) : null}
      </Card>

      {note.length > 0 && !inlineNote ? (
        <Card className="flex-row items-start gap-3 px-3.5 py-3" variant="filled">
          <Icon3D name="bloco-de-notas" size={30} />
          <Text className="min-w-0 flex-1 font-sans text-sm leading-5.25 text-foreground">
            {note}
          </Text>
        </Card>
      ) : null}

      <NodePropertiesSection nodeId={node.id} />

      {node.childrenCount > 0 ? (
        <View className="gap-2.5">
          <SectionTitle
            actionLabel={t('nodes:itemDetails.add')}
            title={t('nodes:itemDetails.insideTitle')}
            variant="overline"
            onAction={() =>
              router.push({ pathname: '/nodes/create', params: { parentId: node.id } })
            }
          />
          <Card variant="outlined">
            {children.map((child, index) => (
              <View key={child.id}>
                {index > 0 ? <ListDivider /> : null}
                <ItemRow
                  node={child}
                  showDate={false}
                  subtitle={child.description ?? undefined}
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

      <ItemHistory
        createdAt={node.createdAt}
        currentParentTitle={environmentTitle}
        history={history}
      />
    </View>
  );
}
