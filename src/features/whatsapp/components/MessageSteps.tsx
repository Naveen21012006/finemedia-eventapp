import { View } from 'react-native';

import { formatInstant } from '@/domain/dates';
import { AppText, colors, spacing } from '@/ui';

import type { MessageLog } from '../domain/log';

/** The three facts that the app knows, each with its own time. None of them says "delivered". */
export function MessageSteps({ log }: { log: MessageLog }) {
  const handOver = log.channel === 'share_sheet' ? 'Share menu opened' : 'Handed to WhatsApp';
  const steps = [
    `Prepared: ${formatInstant(log.preparedAt)}`,
    log.handedOverAt ? `${handOver}: ${formatInstant(log.handedOverAt)}` : 'Not handed over yet',
    log.markedSentAt ? `Marked as sent: ${formatInstant(log.markedSentAt)}` : 'Not marked as sent',
  ];
  return (
    <View style={{ gap: spacing.xs }}>
      {steps.map((step) => (
        <AppText key={step} variant="small" color={colors.textMuted}>
          {step}
        </AppText>
      ))}
    </View>
  );
}
