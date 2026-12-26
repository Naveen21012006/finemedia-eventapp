import { Linking, Share } from 'react-native';

import { openWhatsApp, shareWithSheet } from './handOff';

const text = 'Wedding & party: 100% on?\n*Hall* #1, https://maps.example/x?a=1&b=2, نعم';

let openURL: jest.SpyInstance;
let share: jest.SpyInstance;

beforeEach(() => {
  openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined });
});
afterEach(() => jest.restoreAllMocks());

test('WhatsApp gets exactly this text', async () => {
  await expect(openWhatsApp(text)).resolves.toBe('whatsapp');
  const url = new URL(String(openURL.mock.calls[0]?.[0]));
  expect(`${url.protocol}//${url.host}`).toBe('whatsapp://send');
  expect(url.searchParams.get('text')).toBe(text);
  expect(share).not.toHaveBeenCalled();
});

test('without WhatsApp, Android asks which app to use', async () => {
  openURL.mockRejectedValue(new Error("Could not open URL 'whatsapp://send': No Activity found to handle Intent"));
  await expect(openWhatsApp(text)).resolves.toBe('share_sheet');
  expect(share).toHaveBeenCalledWith({ message: text });
});

test('after any other failure nothing is shared a second time', async () => {
  openURL.mockRejectedValue(new Error('The current activity is gone'));
  await expect(openWhatsApp(text)).rejects.toThrow('Share another way');
  expect(share).not.toHaveBeenCalled();
});

test('the share sheet gets exactly this text', async () => {
  await expect(shareWithSheet(text)).resolves.toBe('share_sheet');
  expect(share).toHaveBeenCalledWith({ message: text });
});
