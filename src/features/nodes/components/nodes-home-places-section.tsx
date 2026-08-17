import { Pressable, Text, View } from 'react-native';

import { nodeContentsLabel, nodeIconFor } from '@/features/nodes/components/node-icon';
import { NodesHomeSection } from '@/features/nodes/components/nodes-home-section';
import type { NodeListItem } from '@/features/nodes/types/node.types';
import { AppIcon } from '@/shared/components/ui/app-icon';
import { colors } from '@/shared/design/theme';

type NodesHomePlacesSectionProps = {
  places: NodeListItem[];
  onOpenPlace: (nodeId: string) => void;
  onViewSpaces: () => void;
};

export function NodesHomePlacesSection({
  places,
  onOpenPlace,
  onViewSpaces,
}: NodesHomePlacesSectionProps) {
  return (
    <NodesHomeSection actionLabel="Espaços" title="Onde você mais busca" onAction={onViewSpaces}>
      {places.length > 0 ? (
        <View className="flex-row flex-wrap gap-3">
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} onPress={() => onOpenPlace(place.id)} />
          ))}
        </View>
      ) : (
        <Text className="font-sans text-sm text-muted-foreground-2">
          Crie um espaço para começar a organizar seus itens.
        </Text>
      )}
    </NodesHomeSection>
  );
}

type PlaceCardProps = {
  place: NodeListItem;
  onPress: () => void;
};

function PlaceCard({ place, onPress }: PlaceCardProps) {
  return (
    <Pressable
      accessibilityLabel={`Abrir ${place.title}`}
      accessibilityRole="button"
      className="min-h-20 min-w-36.25 flex-1 basis-[46%] flex-row items-center gap-3 rounded-xl border border-border bg-white p-3.5 active:opacity-75"
      onPress={onPress}>
      <View className="h-11 w-11 items-center justify-center rounded-lg bg-accent">
        <AppIcon
          color={colors.accentForeground}
          name={nodeIconFor(place.childrenCount)}
          size={22}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-[16px] text-foreground" numberOfLines={1}>
          {place.title}
        </Text>
        <Text className="font-sans text-[13px] text-muted-foreground-3" numberOfLines={1}>
          {nodeContentsLabel(place.childrenCount)}
        </Text>
      </View>
    </Pressable>
  );
}
