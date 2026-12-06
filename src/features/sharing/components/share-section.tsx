import { Children, Fragment, type PropsWithChildren } from 'react';
import { View } from 'react-native';

import { ListDivider, ListGroup } from '@/shared/components/ui/list-row';
import { SectionTitle } from '@/shared/components/ui/section-title';

type ShareSectionProps = PropsWithChildren<{
  title: string;
}>;

export function ShareSection({ title, children }: ShareSectionProps) {
  const rows = Children.toArray(children);

  if (rows.length === 0) {
    return null;
  }

  return (
    <View className="gap-2">
      <SectionTitle className="mx-2" title={title} variant="overline" />
      <ListGroup>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <ListDivider /> : null}
            {row}
          </Fragment>
        ))}
      </ListGroup>
    </View>
  );
}
