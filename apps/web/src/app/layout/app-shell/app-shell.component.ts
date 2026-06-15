import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { EMPTY, catchError, filter, finalize } from 'rxjs';
import { AuthApiService } from '../../core/api/auth-api.service';
import { ProjectsApiService } from '../../core/api/projects-api.service';
import { WorkspacesApiService } from '../../core/api/workspaces-api.service';
import { AuthStateService } from '../../core/auth/auth-state.service';
import { ThemeService } from '../../shared/services/theme.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'tf-app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent],
  templateUrl: './app-shell.component.html',
  styleUrl: './app-shell.component.css',
})
export class AppShellComponent {
  private readonly authApi = inject(AuthApiService);
  private readonly authState = inject(AuthStateService);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly router = inject(Router);
  private readonly themeService = inject(ThemeService);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly currentUser = this.authState.currentUser;
  readonly isAuthenticated = this.authState.isAuthenticated;
  readonly currentWorkspaceId = signal<string | null>(null);
  readonly currentProjectId = signal<string | null>(null);
  readonly currentWorkspaceName = signal<string | null>(null);
  readonly currentProjectName = signal<string | null>(null);
  readonly isSidebarOpen = signal(false);
  readonly pageTitle = computed(() => this.resolvePageTitle());
  isLoggingOut = false;

  constructor() {
    this.themeService.setTheme(this.themeService.theme());
    this.updateRouteContext(this.router.url);
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
    ).subscribe((event) => {
      this.isSidebarOpen.set(false);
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

  openSidebar(): void {
    this.isSidebarOpen.set(true);
  }

  closeSidebar(): void {
    this.isSidebarOpen.set(false);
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
    this.loadRouteNames(workspaceId, projectId);
  }

  private loadRouteNames(workspaceId: string | null, projectId: string | null): void {
    this.currentWorkspaceName.set(null);
    this.currentProjectName.set(null);

    if (!this.isAuthenticated() || !workspaceId) {
      return;
    }

    this.workspacesApi.getWorkspace(workspaceId).pipe(catchError(() => EMPTY)).subscribe((workspace) => {
      this.currentWorkspaceName.set(workspace.name);
    });

    if (!projectId) {
      return;
    }

    this.projectsApi.getProject(workspaceId, projectId).pipe(catchError(() => EMPTY)).subscribe((project) => {
      this.currentProjectName.set(project.name);
    });
  }

  private resolvePageTitle(): string {
    const url = this.router.url.split(/[?#]/, 1)[0] ?? '';

    if (url.includes('/boards')) return 'Boards';
    if (url.includes('/board')) return 'Board';
    if (url.includes('/sprints')) return 'Sprints';
    if (url.includes('/members')) return 'Members';
    if (url.includes('/settings')) return 'Settings';
    if (url.includes('/projects/new')) return 'Create project';
    if (url.includes('/projects')) return this.currentProjectName() || 'Projects';
    if (url.includes('/workspaces/new')) return 'Create workspace';
    if (url.includes('/workspaces')) return this.currentWorkspaceName() || 'Workspaces';
    if (url.includes('/register')) return 'Create account';
    if (url.includes('/login')) return 'Sign in';

    return 'TaskFlow';
  }
}
