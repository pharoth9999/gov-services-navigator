import { BadRequestException, Body, Controller, HttpCode, Post, ServiceUnavailableException } from '@nestjs/common';
import type { ExtractDraft } from './extract-draft.js';
import { ExtractService } from './extract.service.js';

export const MAX_DESCRIPTION_CHARS = 1000;

/**
 * POST /api/extract: drafts facts from the citizen's own words, through the
 * team's AI service (extract.service.ts). The draft is tentative and never
 * holds a record. Without a valid draft it answers 503, and the page asks the
 * questions itself. The description is never logged or stored.
 */
@Controller('extract')
export class ExtractController {
  constructor(private readonly extraction: ExtractService) {}

  @Post()
  @HttpCode(200)
  async extract(@Body() body: unknown): Promise<ExtractDraft> {
    const text = (body as { text?: unknown } | null)?.text;
    if (typeof text !== 'string' || text.trim().length === 0) {
      throw new BadRequestException('Expected { "text": string }');
    }
    if (text.length > MAX_DESCRIPTION_CHARS) {
      throw new BadRequestException(`Description is limited to ${MAX_DESCRIPTION_CHARS} characters`);
    }
    const draft = await this.extraction.draft(text);
    if (!draft) {
      throw new ServiceUnavailableException({
        status: 'extraction_unavailable',
        message: 'Assisted extraction is unavailable. Use the guided form.',
      });
    }
    return draft;
  }
}
