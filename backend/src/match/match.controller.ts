import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import { ReferenceService } from '../reference/reference.service.js';
import { MATCH_FIELDS, evaluateMatch, type MatchInput } from './matcher.js';

/**
 * POST /api/match. No model. Accepts only the confirmed structured fields;
 * any other key (a record ID, a fee, a prompt) is rejected so the result can
 * only come from the server-side lookup (brief T23).
 */
@Controller('match')
export class MatchController {
  constructor(private readonly reference: ReferenceService) {}

  @Post()
  @HttpCode(200)
  async match(@Body() body: unknown) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Expected a JSON object');
    }
    const extra = Object.keys(body).filter(
      (k) => !(MATCH_FIELDS as readonly string[]).includes(k),
    );
    if (extra.length) {
      // A user-controlled key could itself contain personal details.
      throw new BadRequestException('Unexpected fields');
    }
    return evaluateMatch(body as MatchInput, await this.reference.get());
  }
}
