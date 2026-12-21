import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ReferenceService } from './reference.service.js';

/** Labels the guided form needs. Never the 60-row index. */
@Controller('reference')
export class ReferenceController {
  constructor(private readonly reference: ReferenceService) {}

  @Get()
  async get() {
    const d = await this.reference.get();
    if (!d) throw new ServiceUnavailableException('Reference data unavailable');
    return {
      version: d.version,
      odc_dataset_year: d.metadata.odc_dataset_year,
      khans: d.khans,
      home_types: d.home_types,
      actions: d.actions,
      services: Object.fromEntries(
        Object.entries(d.services).map(([k, s]) => [k, { en: s.en, km: s.km }]),
      ),
      notice: d.notice,
      owso_contact: d.sources.owso_contact,
    };
  }
}
