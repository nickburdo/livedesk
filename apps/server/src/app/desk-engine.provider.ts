import { Provider } from '@nestjs/common';
import {
  DEFAULT_ENGINE_CONFIG,
  DeskEngine,
  systemClock,
  systemRandom,
  SystemScheduler,
} from '@livedesk/desk-engine';

export const deskEngineProvider: Provider = {
  provide: DeskEngine,
  useFactory: () =>
    new DeskEngine(
      {
        clock: systemClock,
        random: systemRandom,
        scheduler: new SystemScheduler(),
      },
      DEFAULT_ENGINE_CONFIG,
    ),
};
