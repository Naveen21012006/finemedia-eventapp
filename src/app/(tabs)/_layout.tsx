import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConfirmations } from '@/features/confirmations/state/useConfirmations';
import { NewEventButton } from '@/features/events/components/NewEventButton';
import { colors, fonts, Icon, type IconName, spacing } from '@/ui';

/** The navigator's own 49 dp cut off the lower edge of the labels. */
const TAB_BAR_HEIGHT = 58;

const badge = (count: number) => (count > 99 ? '99+' : count || undefined);

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Icon name={name} color={color} size={size} />;
  };

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { waiting, expired } = useConfirmations();

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.onPrimary,
        headerTitleStyle: { fontFamily: fonts.semiBold },
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        // Beside the icon, as the navigator does it on wide screens, the badge would touch the label.
        tabBarLabelPosition: 'below-icon',
        // The margin gives back the navigator's own padding, so that five labels fit on a phone 320 dp wide.
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11, marginHorizontal: -spacing.xs },
        // Five labels share the width of a phone, so larger ones would be cut off. Screen readers get the full title.
        tabBarAllowFontScaling: false,
        tabBarStyle: {
          height: TAB_BAR_HEIGHT + insets.bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarBadgeStyle: { backgroundColor: colors.danger, color: colors.onDanger, fontFamily: fonts.medium },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Dashboard', tabBarIcon: icon('dashboard'), headerRight: () => <NewEventButton /> }}
      />
      <Tabs.Screen name="calendar" options={{ title: 'Calendar', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen
        name="confirmations"
        options={{
          title: 'Confirmation centre',
          tabBarLabel: 'To confirm',
          tabBarIcon: icon('confirmations'),
          tabBarBadge: badge(waiting.length + expired.length),
        }}
      />
      <Tabs.Screen name="reminders" options={{ title: 'Reminders', tabBarIcon: icon('reminders') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}
