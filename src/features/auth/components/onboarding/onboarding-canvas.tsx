import { type PropsWithChildren, useState } from 'react';
import { type LayoutChangeEvent, View } from 'react-native';

const CANVAS_WIDTH = 390;
const CANVAS_HEIGHT = 430;

export function OnboardingCanvas({ children }: PropsWithChildren) {
  const [scale, setScale] = useState(1);

  function onLayout({ nativeEvent: { layout } }: LayoutChangeEvent): void {
    setScale(Math.min(layout.width / CANVAS_WIDTH, layout.height / CANVAS_HEIGHT));
  }

  return (
    <View className="flex-1 items-center justify-center overflow-hidden" onLayout={onLayout}>
      <View className="h-107.5 w-97.5 overflow-hidden" style={{ transform: [{ scale }] }}>
        {children}
      </View>
    </View>
  );
}
