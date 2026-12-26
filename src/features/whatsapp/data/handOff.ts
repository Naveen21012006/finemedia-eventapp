import { Linking, Share } from 'react-native';

import { AppError } from '@/services/errors';

import type { ShareChannel } from '../domain/log';

/**
 * Hands a message to another app and reports which way it took. This is all the app can know: Android does not say
 * whether the message was sent. An automated channel could take the place of this function later.
 */
export type HandOff = (text: string) => Promise<ShareChannel>;

export const shareWithSheet: HandOff = async (text) => {
  await Share.share({ message: text });
  return 'share_sheet';
};

/** Opens WhatsApp through its documented link. The admin picks the group there and taps send. */
export const openWhatsApp: HandOff = async (text) => {
  try {
    await Linking.openURL(`whatsapp://send?text=${encodeURIComponent(text)}`);
    return 'whatsapp';
  } catch (error) {
    // Only this answer proves that no WhatsApp is installed. After any other one, WhatsApp may already be open, and a
    // second hand-over could post the message twice.
    if (error instanceof Error && error.message.includes('No Activity found')) return shareWithSheet(text);
    throw new AppError('WhatsApp could not be opened. Use "Share another way" instead.');
  }
};
