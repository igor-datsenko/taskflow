import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import {Component, inject, OnInit, signal} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { Workspace } from '../../../core/models';

@Component({
  selector: 'tf-workspace-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './workspace-detail.component.html',
  styleUrl: './workspace-detail.component.css',
})
export class WorkspaceDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workspacesApi = inject(WorkspacesApiService);

  workspace: Workspace | null = null;
  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  isLoading =  signal(false);
  errorMessage = signal('');

  ngOnInit() {
    this.loadWorkspace();
  }

  loadWorkspace(): void {
    console.log('start loading workspace');
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        this.workspace = workspace;
        this.isLoading.set(false);
        console.log('workspace loaded', this.isLoading());
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.isLoading.set(false);
        console.log('error loading workspace', this.isLoading());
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
