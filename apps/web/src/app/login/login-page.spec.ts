import { makeOperator, makeSnapshot } from '@livedesk/models/testing';
import { Operator } from '@livedesk/models';
import { TestBed } from '@angular/core/testing';
import { provideState, provideStore, Store } from '@ngrx/store';
import { queueFeature, SocketActions } from '@livedesk/queue';
import { provideRouter, Router } from '@angular/router';
import { SessionService } from '../session/session.service';
import { LoginPage } from './login-page';

describe('Login page', () => {
  const ANN: Operator = makeOperator({ id: 'op-1', name: 'Ann' });

  async function prepare() {
    const signIn = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(queueFeature),
        provideRouter([]),
        { provide: SessionService, useValue: { signIn } },
      ],
    });
    const store = TestBed.inject(Store);
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...host.querySelectorAll('button')].find((b) =>
        b.textContent?.includes(text),
      );
    const snapshotArrives = async (operators: Operator[]) => {
      store.dispatch(
        SocketActions.snapshotReceived({
          snapshot: makeSnapshot({ operators }),
        }),
      );
      await fixture.whenStable();
    };

    return { signIn, navigate, button, snapshotArrives };
  }

  it('choosing an operator signs in and opens the queue', async () => {
    const { signIn, navigate, button, snapshotArrives } = await prepare();
    await snapshotArrives([ANN]);
    button('Ann')?.click();

    expect(signIn).toHaveBeenCalledWith({
      role: 'operator',
      operatorId: 'op-1',
    });
    expect(navigate).toHaveBeenCalledWith('/queue');
    expect(signIn).toHaveBeenCalledBefore(navigate);
  });
});
