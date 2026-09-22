import { useTranslation } from 'react-i18next';
import { Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import {
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import {
  ONBOARDING_SLIDES,
  type OnboardingSlide,
} from '@/features/auth/components/onboarding-slides';
import { hasSeenWelcome, markWelcomeAsSeen } from '@/features/auth/services/welcome-seen-storage';
import { Button } from '@/shared/components/ui/button';
import { Screen } from '@/shared/components/ui/screen';
import { cn } from '@/shared/lib/cn';

const HORIZONTAL_PADDING = 20;

function finish(): void {
  markWelcomeAsSeen();
  router.replace('/sign-in');
}

export default function WelcomeScreen() {
  const { t } = useTranslation(['auth', 'common']);
  const [seenWelcome] = useState(hasSeenWelcome);
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const { width } = useWindowDimensions();
  const slideWidth = width;
  const isLast = index === ONBOARDING_SLIDES.length - 1;

  if (seenWelcome) {
    return <Redirect href="/sign-in" />;
  }

  function next(): void {
    if (isLast) {
      finish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  }

  function onMomentumEnd(event: NativeSyntheticEvent<NativeScrollEvent>): void {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / slideWidth));
  }

  return (
    <Screen contentClassName="px-0" edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="auto" />
      <View className="h-12 flex-row items-center justify-end px-5">
        <Pressable accessibilityRole="button" hitSlop={8} onPress={finish}>
          <Text className="font-sans-medium text-body text-muted-foreground">
            {t('auth:welcome.skip')}
          </Text>
        </Pressable>
      </View>

      <FlatList
        bounces={false}
        data={ONBOARDING_SLIDES}
        getItemLayout={(_, itemIndex) => ({
          length: slideWidth,
          offset: slideWidth * itemIndex,
          index: itemIndex,
        })}
        horizontal
        keyExtractor={(slide) => slide.key}
        pagingEnabled
        ref={listRef}
        renderItem={({ item }) => {
          const Illustration = item.illustration;
          return (
            <View
              className="gap-10"
              style={{ width: slideWidth, paddingHorizontal: HORIZONTAL_PADDING }}>
              <Illustration />
              <View className="items-center gap-3 px-2">
                <Text className="text-center font-sans-extrabold text-5xl leading-9 tracking-tighter text-foreground">
                  {t(`auth:welcome.slides.${item.key}.title`)}
                </Text>
                <Text className="text-center font-sans text-body leading-7 text-muted-foreground">
                  {t(`auth:welcome.slides.${item.key}.description`)}
                </Text>
              </View>
            </View>
          );
        }}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumEnd}
      />

      <View className="gap-6 px-5 pb-4">
        <View className="flex-row items-center justify-center gap-2">
          {ONBOARDING_SLIDES.map((slide, slideIndex) => (
            <View
              key={slide.key}
              className={cn(
                'h-2 rounded-full',
                slideIndex === index ? 'w-9 bg-primary' : 'w-2 bg-border-strong',
              )}
            />
          ))}
        </View>
        <Button label={isLast ? t('auth:welcome.start') : t('common:next')} onPress={next} />
      </View>
    </Screen>
  );
}
