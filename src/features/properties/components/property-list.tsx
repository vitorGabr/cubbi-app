import type { ReactNode } from 'react';
import { View } from 'react-native';

import { groupProperties } from '@/features/properties/services/property-rules';
import type { PropertyDraft } from '@/features/properties/types/property.types';
import { SectionTitle } from '@/shared/components/ui/section-title';

type PropertyListProps<Property> = {
  properties: readonly Property[];
  renderRow: (property: Property, index: number) => ReactNode;
  footer?: ReactNode;
};

export function PropertyList<Property extends Pick<PropertyDraft, 'kind'>>({
  properties,
  renderRow,
  footer,
}: PropertyListProps<Property>) {
  return (
    <View className="gap-1">
      {groupProperties(properties).map((section, sectionIndex) => (
        <View key={`${section.group}-${section.columns}`}>
          {section.title ? (
            <View className={sectionIndex > 0 ? 'pb-1.5 pt-2' : 'pb-1.5'}>
              <SectionTitle title={section.title} variant="overline" />
            </View>
          ) : null}
          <View className={section.columns === 2 ? 'flex-row flex-wrap' : undefined}>
            {section.properties.map((property) => (
              <View
                className={section.columns === 2 ? 'w-1/2 pr-3' : undefined}
                key={properties.indexOf(property)}>
                {renderRow(property, properties.indexOf(property))}
              </View>
            ))}
          </View>
        </View>
      ))}
      {footer}
    </View>
  );
}
