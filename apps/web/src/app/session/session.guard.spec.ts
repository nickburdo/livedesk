import { SessionRole } from '@livedesk/models';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { SessionService } from './session.service';
import { signal } from '@angular/core';
import { sessionGuard } from './session.guard';

describe('Session Guard', () => {
  function prepare(role: SessionRole | null) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { role: signal(role) } },
      ],
    });
    const result = TestBed.runInInjectionContext(() =>
      sessionGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    const router = TestBed.inject(Router);

    return { result, router };
  }

  it('lets a signed-in user through', () => {
    const { result } = prepare({ role: 'supervisor' });

    expect(result).toBe(true);
  });

  it('sends a user without a role to login', () => {
    const { result, router } = prepare(null);

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });
});
