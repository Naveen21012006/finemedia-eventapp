import { SymbolView } from 'expo-symbols';
import { useWindowDimensions, type ColorValue } from 'react-native';

import { colors } from '../theme/tokens';

const symbols = {
  add: 'add',
  back: 'chevron_left',
  backup: 'save',
  calendar: 'calendar_month',
  category: 'sell',
  check: 'check_circle',
  clock: 'schedule',
  close: 'close',
  company: 'storefront',
  confirmations: 'task_alt',
  dashboard: 'space_dashboard',
  expand: 'expand_more',
  forward: 'chevron_right',
  info: 'info',
  reminders: 'notifications',
  person: 'person',
  phone: 'call',
  place: 'location_on',
  settings: 'settings',
  text: 'notes',
  warning: 'warning',
} as const;

export type IconName = keyof typeof symbols;

interface IconProps {
  name: IconName;
  color?: ColorValue;
  size?: number;
}

/** Decoration only: the text next to it, or the label of the button around it, carries the meaning. */
export function Icon({ name, color = colors.textMuted, size = 22 }: IconProps) {
  // The symbol is a character, which grows with the text size of the phone. Its box does not.
  const { fontScale } = useWindowDimensions();
  return (
    <SymbolView
      name={{ android: symbols[name], web: symbols[name] }}
      tintColor={color}
      size={size / fontScale}
      style={{ width: size, height: size }}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
