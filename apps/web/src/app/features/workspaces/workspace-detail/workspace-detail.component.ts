import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { Workspace } from '../../../core/models';
import { BadgeComponent } from '../../../shared/ui/badge/badge.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';

@Component({
  selector: 'tf-workspace-detail',
  standalone: true,
  imports: [BadgeComponent, CardComponent, CommonModule, ErrorStateComponent, LoadingStateComponent, PageHeaderComponent, RouterLink],
  templateUrl: './workspace-detail.component.html',
  styleUrl: './workspace-detail.component.css',
})
export class WorkspaceDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workspacesApi = inject(WorkspacesApiService);

  workspace: Workspace | null = null;
  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  isLoading = signal(false);
  errorMessage = signal('');

  ngOnInit(): void {
    this.loadWorkspace();
  }

  get canCreateProject(): boolean {
    return this.workspace?.currentUserRole !== 'VIEWER';
  }

  loadWorkspace(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        this.workspace = workspace;
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.isLoading.set(false);
      },
    });
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have access to this workspace.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Workspace not found.';
    }

    return 'Failed to load workspace. Try again in a moment.';
  }
}
