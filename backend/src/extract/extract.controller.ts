import { BadRequestException, Body, Controller, HttpCode, Post, ServiceUnavailableException } from '@nestjs/common';

export const MAX_DESCRIPTION_CHARS = 1000;

/**
 * POST /api/extract — STUB.
 *
 * Planned: one server-side model call per description that returns an
 * ExtractDraft (see extract-draft.ts), validated with parseDraft(). The model
 * receives only the description plus the allowed categories and khan names,
 * never the 60-row index. No provider is wired up yet: the model choice
 * depends on access and the organizers' AI policy.
 *
 * Until then it answers 503 so the frontend falls back to the guided form.
 * The description is never logged or stored.
 */
@Controller('extract')
export class ExtractController {
  @Post()
  @HttpCode(200)
  extract(@Body() body: unknown) {
    const text = (body as { text?: unknown } | null)?.text;
    if (typeof text !== 'string' || text.trim().length === 0) {
      throw new BadRequestException('Expected { "text": string }');
    }
    if (text.length > MAX_DESCRIPTION_CHARS) {
      throw new BadRequestException(`Description is limited to ${MAX_DESCRIPTION_CHARS} characters`);
    }
    throw new ServiceUnavailableException({
      status: 'extraction_unavailable',
      message: 'Assisted extraction is not configured. Use the guided form.',
    });
  }
}
