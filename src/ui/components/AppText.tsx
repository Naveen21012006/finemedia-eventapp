import { Text, type TextProps } from 'react-native';

import { colors, typography, type TextVariant } from '../theme/tokens';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
}

/** The only text component screens should use, so type and font scaling stay consistent. */
export function AppText({ variant = 'body', color = colors.text, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typography[variant], { color }, style]} />;
}
