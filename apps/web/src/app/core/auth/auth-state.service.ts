import { Injectable, computed, signal } from '@angular/core';
import type { AuthResponse, AuthTokens, User } from '../models';

const ACCESS_TOKEN_KEY = 'taskflow.accessToken';
const REFRESH_TOKEN_KEY = 'taskflow.refreshToken';
const USER_KEY = 'taskflow.user';

@Injectable({ providedIn: 'root' })
export class AuthStateService {
  private readonly userSignal = signal<User | null>(this.restoreUser());
  private readonly accessTokenSignal = signal<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY));
  private readonly refreshTokenSignal = signal<string | null>(localStorage.getItem(REFRESH_TOKEN_KEY));

  readonly currentUser = this.userSignal.asReadonly();
  readonly accessToken = this.accessTokenSignal.asReadonly();
  readonly refreshToken = this.refreshTokenSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.accessTokenSignal() && this.userSignal()));

  setAuth(response: AuthResponse): void {
    this.setUser(response.user);
    this.setTokens(response.tokens);
  }

  setTokens(tokens: AuthTokens): void {
    this.accessTokenSignal.set(tokens.accessToken);
    this.refreshTokenSignal.set(tokens.refreshToken);
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
  }

  setUser(user: User): void {
    this.userSignal.set(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  clearAuth(): void {
    this.userSignal.set(null);
    this.accessTokenSignal.set(null);
    this.refreshTokenSignal.set(null);
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  private restoreUser(): User | null {
    const storedUser = localStorage.getItem(USER_KEY);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  }
}
