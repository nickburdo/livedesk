import { AppHeader } from './app-header';
import { SessionRole } from '@livedesk/models';
import { TestBed } from '@angular/core/testing';
import { provideState, provideStore } from '@ngrx/store';
import { queueFeature } from '@livedesk/queue';
import { provideRouter } from '@angular/router';
import { SessionService } from '../session/session.service';
import { signal } from '@angular/core';

describe('AppHeader', () => {
  async function prepare(role: SessionRole) {
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(queueFeature),
        provideRouter([]),
        { provide: SessionService, useValue: { role: signal(role) } },
      ],
    });
    const fixture = TestBed.createComponent(AppHeader);
    await fixture.whenStable();

    return fixture.nativeElement as HTMLElement;
  }

  it('before the snapshot shows the operator id', async () => {
    const host = await prepare({ role: 'operator', operatorId: 'op-1' });

    expect(host.textContent).toContain('op-1');
  });
});
