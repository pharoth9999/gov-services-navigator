import { Injectable, Logger } from '@nestjs/common';
import { ReferenceService } from '../reference/reference.service.js';
import { parseDraft, type ExtractDraft } from './extract-draft.js';
import { normalizeKhmerDigits } from './khmer-digits.js';

const DEFAULT_URL = 'https://f5-ai.onrender.com/extract';
/** Shorter than the frontend's wait (extractService.ts), so the browser gets our answer and not its own timeout. */
export const EXTRACT_TIMEOUT_MS = 25_000;

/**
 * Asks the team's AI service to draft facts from a description. It gets the
 * text and nothing else: no records, no address of the citizen. The token stays
 * on this server.
 *
 * Every failure gives null, and logs only what kind it was: never the
 * description, the answer or the token.
 */
@Injectable()
export class ExtractService {
  private readonly logger = new Logger(ExtractService.name);

  constructor(private readonly reference: ReferenceService) {}

  async draft(text: string): Promise<ExtractDraft | null> {
    // Read here and not at import: ConfigModule loads .env after this file.
    const url = process.env.EXTRACT_API_URL || DEFAULT_URL;
    const token = process.env.EXTRACT_API_KEY;
    if (!token) return this.fail('EXTRACT_API_KEY is not set');
    const dataset = await this.reference.get();
    if (!dataset) return this.fail('reference data is unavailable');

    let answer: unknown;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-F5-Token': token },
        body: JSON.stringify({ text: normalizeKhmerDigits(text) }),
        redirect: 'error', // never hand the text or the token to another address
        signal: AbortSignal.timeout(EXTRACT_TIMEOUT_MS),
      });
      if (!res.ok) return this.fail(`the AI service answered ${res.status}`);
      answer = await res.json();
    } catch (err) {
      return this.fail((err as Error).name === 'TimeoutError' ? 'the AI service timed out' : 'the AI service gave no readable answer');
    }
    return parseDraft(answer, new Set(dataset.khans.map((k) => k.code))) ?? this.fail('the draft did not pass validation');
  }

  private fail(reason: string): null {
    this.logger.warn(`No draft: ${reason}.`);
    return null;
  }
}
