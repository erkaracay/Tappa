import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { palette } from '@/theme/tokens';

/** Screen on the ground colour. A paper grain texture comes later. */
export function Screen({
  children,
  footer,
  scroll = true,
  contentContainerStyle,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  scroll?: boolean;
  contentContainerStyle?: ScrollViewProps['contentContainerStyle'];
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: palette.ground }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 120 }, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          // Keep the focused field above the keyboard (iOS), and let taps on buttons through.
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, paddingTop: insets.top + 8 }, contentContainerStyle as object]}>{children}</View>
      )}
      {footer}
    </View>
  );
}
