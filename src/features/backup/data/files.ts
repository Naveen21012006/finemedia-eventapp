import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/** Far more than thousands of events need. A video picked by mistake must not fill the memory of the phone. */
const MAX_BYTES = 20_000_000;

/** Hands the file to the app that the person chooses, such as Drive or email. Android does not say what became of it. */
export async function shareFile(name: string, text: string): Promise<void> {
  // The other app may still be reading the file later, so it stays until the next backup.
  const folder = new Directory(Paths.cache, 'backup');
  if (folder.exists) folder.delete();
  folder.create();
  const file = new File(folder, name);
  await file.write(text);
  await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Save the backup' });
}

/** Returns null when nothing was chosen. */
export async function pickFile(): Promise<string | null> {
  // Without a filter, because apps such as Drive do not always recognise the type of the file.
  const { result: file } = await File.pickFileAsync();
  if (!file) return null;
  return (file.size ?? 0) > MAX_BYTES ? '' : file.text();
}
