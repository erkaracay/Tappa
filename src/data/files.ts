import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';

/**
 * Ticket files live in the app's own documents folder, so they open with no
 * internet and survive the picker's temporary copies being cleaned up.
 */
export function ticketDir() {
  const dir = new Directory(Paths.document, 'tickets');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function keep(uri: string, name: string) {
  if (Platform.OS === 'web') return uri;
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.')) : '';
  const dest = new File(ticketDir(), `${randomUUID()}${ext}`);
  new File(uri).copy(dest);
  return dest.uri;
}

export type PickedFile = { uri: string; name: string; mime: string };

/** PDF or image from Files / Drive / mail attachments. */
export async function pickDocument(): Promise<PickedFile[]> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/pdf', 'image/*'],
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (res.canceled) return [];
  return res.assets.map((a) => ({
    uri: keep(a.uri, a.name),
    name: a.name,
    mime: a.mimeType ?? (a.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
  }));
}

/** Screenshots of tickets from the photo library. */
export async function pickScreenshots(): Promise<PickedFile[]> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, quality: 1 });
  if (res.canceled) return [];
  return res.assets.map((a, i) => {
    const name = a.fileName ?? `ekran-${i + 1}.jpg`;
    return { uri: keep(a.uri, name), name, mime: a.mimeType ?? 'image/jpeg' };
  });
}

/** Open a stored file in the system viewer (Quick Look on iPhone). */
export async function openFile(uri: string) {
  if (Platform.OS === 'web') {
    window.open(uri, '_blank');
    return;
  }
  const f = new File(uri);
  if (await File.canPreview(f)) await File.preview(f);
}

export function deleteLocalFile(uri: string) {
  if (Platform.OS === 'web') return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone; nothing to do.
  }
}
