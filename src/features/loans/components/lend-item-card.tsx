import { Text, View } from 'react-native';

import { Card } from '@/shared/components/ui/card';
import { GlyphTile, type GlyphName } from '@/shared/components/ui/glyph';

type LendItemCardProps = {
  icon: GlyphName;
  title: string;
  path: string;
};

export function LendItemCard({ icon, title, path }: LendItemCardProps) {
  return (
    <Card className="flex-row items-center gap-3 px-3.5 py-2" variant="filled">
      <GlyphTile name={icon} size={40} />
      <View className="min-w-0 flex-1">
        <Text className="font-sans-bold text-subhead text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {path ? (
          <Text className="font-sans text-footnote text-muted-foreground" numberOfLines={1}>
            {path}
          </Text>
        ) : null}
      </View>
    </Card>
  );
}
