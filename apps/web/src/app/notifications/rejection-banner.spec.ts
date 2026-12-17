import { TestBed } from '@angular/core/testing';
import { provideState, provideStore, Store } from '@ngrx/store';
import { queueFeature, Rejection, SocketActions } from '@livedesk/queue';
import { RejectionBanner } from './rejection-banner';

describe('RejectionBanner', () => {
  const REJECTION: Rejection = {
    command: 'operator.set-status',
    reason: 'operator-busy',
  };

  async function prepare() {
    TestBed.configureTestingModule({
      providers: [provideStore(), provideState(queueFeature)],
    });
    const store = TestBed.inject(Store);
    const fixture = TestBed.createComponent(RejectionBanner);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const banner = () => host.querySelector('[role="alert"]');
    const rejectionArrives = async () => {
      store.dispatch(SocketActions.commandRejected({ rejection: REJECTION }));
      await fixture.whenStable();
    };
    const dismiss = async () => {
      host.querySelector('button')?.click();
      await fixture.whenStable();
    };

    return { banner, rejectionArrives, dismiss };
  }

  it('shows nothing without a rejection', async () => {
    const { banner } = await prepare();

    expect(banner()).toBeNull();
  });

  it('shows the rejection text', async () => {
    const { banner, rejectionArrives } = await prepare();
    await rejectionArrives();

    expect(banner()?.textContent).toContain('Close your current ticket first.');
  });

  it('dismiss hides the banner', async () => {
    const { banner, rejectionArrives, dismiss } = await prepare();
    await rejectionArrives();
    await dismiss();

    expect(banner()).toBeNull();
  });
});
