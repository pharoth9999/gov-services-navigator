import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ReferenceService } from './reference.service.js';

/**
 * Labels the guided form needs, each khan's One Window office, and the office
 * questions a brief shows when there is no match. Never the 60-row index, topics, bands, fees or IDs.
 */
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
        Object.entries(d.services).map(([k, s]) => [
          k,
          { en: s.en, km: s.km, ask: s.ask },
        ]),
      ),
      common_office_question: d.common_office_question,
      notice: d.notice,
      owso_contact: d.sources.owso_contact,
      owso_home: d.sources.owso_home,
      sources: {
        services: d.sources.odc_metadata,
        offices: d.sources.odc_offices,
      },
    };
  }
}
