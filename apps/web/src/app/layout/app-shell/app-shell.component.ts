import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { EMPTY, catchError, filter, finalize } from 'rxjs';
import { AuthApiService } from '../../core/api/auth-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';

@Component({
  selector: 'tf-app-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterOutlet],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly authState = inject(AuthStateService);
  private readonly router = inject(Router);

  readonly currentUser = this.authState.currentUser;
  readonly isAuthenticated = this.authState.isAuthenticated;
  readonly currentWorkspaceId = signal<string | null>(null);
  readonly currentProjectId = signal<string | null>(null);
  isLoggingOut = false;

  constructor() {
    this.updateRouteContext(this.router.url);
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    ).subscribe((event) => {
      this.updateRouteContext(event.urlAfterRedirects);
    });
  }

  logout(): void {
    const refreshToken = this.authState.refreshToken();
    this.isLoggingOut = true;

    const finishLogout = (): void => {
      this.authState.clearAuth();
      void this.router.navigate(['/login']);
    };

    if (!refreshToken) {
      finishLogout();
      this.isLoggingOut = false;
      return;
    }

    this.authApi.logout(refreshToken).pipe(
      catchError(() => EMPTY),
      finalize(() => {
        finishLogout();
        this.isLoggingOut = false;
      }),
    ).subscribe();
  }

  private updateRouteContext(url: string): void {
    const path = url.split(/[?#]/, 1)[0] ?? '';
    const segments = path.split('/').filter(Boolean);
    const workspaceIndex = segments.indexOf('workspaces');
    const projectsIndex = segments.indexOf('projects');
    const workspaceId = workspaceIndex >= 0 ? segments[workspaceIndex + 1] ?? null : null;
    const projectSegment = projectsIndex >= 0 ? segments[projectsIndex + 1] ?? null : null;
    const projectId = projectSegment === 'new' ? null : projectSegment;

    this.currentWorkspaceId.set(workspaceId);
    this.currentProjectId.set(projectId);
  }
}
