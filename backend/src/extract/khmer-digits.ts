/** Converts Khmer digits ០-៩ to ASCII for parsing. Keep the original text for review. */
export function normalizeKhmerDigits(text: string): string {
  return text.replace(/[\u17E0-\u17E9]/g, (ch) => String(ch.charCodeAt(0) - 0x17e0));
}
