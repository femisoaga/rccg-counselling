import { languageTags, type Language, type TranslationKey } from './i18n';

export const staggeredTeachings = new Set<TranslationKey>([
  'purpose', 'bridge', 'newLife', 'prayerCheck', 'salvationPrayer', 'welcomeFamily', 'memberBlessing',
]);

export function splitTeaching(text: string, language: Language): string[] {
  const paragraphs = text.split('\n\n');
  const segments = paragraphs.length > 1 ? paragraphs : Array.from(
    new Intl.Segmenter(languageTags[language], { granularity: 'sentence' }).segment(text),
    item => item.segment.trim(),
  );
  if (segments.length < 2) return [text];
  const separator = paragraphs.length > 1 ? '\n\n' : ' ';
  let boundary = 1;
  let difference = Infinity;
  for (let i = 1; i < segments.length; i++) {
    const current = Math.abs(segments.slice(0, i).join(separator).length - text.length / 2);
    if (current < difference) { difference = current; boundary = i; }
  }
  return [segments.slice(0, boundary).join(separator), segments.slice(boundary).join(separator)];
}

export interface SessionRecord {
  reference: string;
  name: string;
  address: string;
  phone: string;
  prayer: string;
  prayed: boolean;
  member: boolean;
  completedAt: string;
}

export function createReference() {
  return `RCCG-ALTAR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export function mapsSearch(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function mapsDirections(name: string, address: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${name}, ${address}`)}`;
}

export function sessionsCsv(records: SessionRecord[]): string {
  const cell = (value: string) => {
    // A spreadsheet must treat user-supplied values as text, never as formulas.
    const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const rows = [['Reference', 'Name', 'Area', 'Phone', 'Prayer request', 'Salvation prayer confirmed', 'RCCG member', 'Completed at', 'Delivery status'],
    ...records.map(record => [record.reference, record.name, record.address, record.phone, record.prayer,
      String(record.prayed), String(record.member), record.completedAt, 'Not forwarded'])];
  return '\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n');
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
