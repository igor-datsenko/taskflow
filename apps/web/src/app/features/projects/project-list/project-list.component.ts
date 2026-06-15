import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { ProjectSummary, Workspace } from '../../../core/models';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { EmptyStateComponent } from '../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';

@Component({
  selector: 'tf-project-list',
  standalone: true,
  imports: [BadgeComponent, CardComponent, CommonModule, EmptyStateComponent, ErrorStateComponent, LoadingStateComponent, PageHeaderComponent, RouterLink],
  templateUrl: './project-list.component.html',
  styleUrl: './project-list.component.css',
})
export class ProjectListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly workspacesApi = inject(WorkspacesApiService);

  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  workspace = signal<Workspace | null>(null);
  projects = signal<ProjectSummary[]>([]);
  isLoading = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.load();
  }

  get canCreateProject(): boolean {
    return this.workspace()?.currentUserRole !== 'VIEWER';
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        this.workspace.set(workspace);
        this.loadProjects();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load workspace'));
        this.isLoading.set(false);
      },
    });
  }

  private loadProjects(): void {
    this.projectsApi.getProjects(this.workspaceId).subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load projects'));
        this.isLoading.set(false);
      },
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to view projects in this workspace.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Workspace not found.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
