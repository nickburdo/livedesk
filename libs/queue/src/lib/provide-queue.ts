import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { provideState } from '@ngrx/store';
import { queueFeature } from './queue-feature';
import { provideEffects } from '@ngrx/effects';
import * as socketEffects from './socket-effects';
import * as connectionEffects from './connection-effects';
import * as commandEffects from './command-effects';

export function provideQueue(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideState(queueFeature),
    provideEffects(socketEffects, connectionEffects, commandEffects),
  ]);
}
