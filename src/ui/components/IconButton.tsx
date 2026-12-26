import { Pressable, StyleSheet } from 'react-native';

import { colors, minTouchTarget, radius } from '../theme/tokens';
import { Icon, type IconName } from './Icon';

interface IconButtonProps {
  icon: IconName;
  /** Read out by screen readers, because the button shows no text. */
  label: string;
  onPress: () => void;
  color?: string;
}

export function IconButton({ icon, label, onPress, color = colors.primary }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} color={color} size={24} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.6 },
});
