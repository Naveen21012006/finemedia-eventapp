import { StyleSheet, View } from 'react-native';

import { noticeColors, radius, spacing, type NoticeTone } from '../theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const icons: Record<NoticeTone, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'warning',
  error: 'warning',
};

interface NoticeProps {
  tone: NoticeTone;
  title?: string;
  message: string;
}

/** A short message inside a page. Screen readers read it out as soon as it appears, unless it is only information. */
export function Notice({ tone, title, message }: NoticeProps) {
  const palette = noticeColors[tone];

  return (
    <View
      accessibilityLiveRegion={tone === 'info' ? 'none' : 'polite'}
      style={[styles.notice, { backgroundColor: palette.background }]}
    >
      <Icon name={icons[tone]} color={palette.icon} />
      <View style={styles.text}>
        {title ? (
          <AppText variant="label" color={palette.text}>
            {title}
          </AppText>
        ) : null}
        <AppText variant="small" color={palette.text}>
          {message}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', gap: spacing.md, padding: spacing.md, borderRadius: radius.sm },
  text: { flex: 1, gap: spacing.xs },
});
