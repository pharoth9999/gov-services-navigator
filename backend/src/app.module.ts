import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/data-source.js';
import { ExtractController } from './extract/extract.controller.js';
import { ExtractService } from './extract/extract.service.js';
import { MatchController } from './match/match.controller.js';
import { ReferenceController } from './reference/reference.controller.js';
import { ReferenceService } from './reference/reference.service.js';
import { rateLimitOptions } from './rate-limit.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...databaseOptions(), migrationsRun: false }),
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        rateLimitOptions(
          config.get<string>('RATE_LIMIT_PER_MINUTE'),
          config.get<string>('EXTRACT_RATE_LIMIT_PER_MINUTE'),
        ),
    }),
  ],
  controllers: [ReferenceController, MatchController, ExtractController],
  providers: [
    ReferenceService,
    ExtractService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
