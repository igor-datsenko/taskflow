import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { EMPTY, catchError, finalize } from 'rxjs';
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
  isLoggingOut = false;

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
}
