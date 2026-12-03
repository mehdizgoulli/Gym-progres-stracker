import { Module } from '@nestjs/common';

import { OFF_FETCH, OpenFoodFactsClient } from './open-food-facts.client.js';

@Module({
  providers: [
    OpenFoodFactsClient,
    // Resolved per call, so that tests can replace the global and never reach the real service.
    {
      provide: OFF_FETCH,
      useValue: (...args: Parameters<typeof fetch>) => globalThis.fetch(...args),
    },
  ],
  exports: [OpenFoodFactsClient],
})
export class OpenFoodFactsModule {}
