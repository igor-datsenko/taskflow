import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { WorkspaceSummary } from '../../../core/models';

@Component({
  selector: 'tf-workspace-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './workspace-list.component.html',
  styleUrl: './workspace-list.component.css',
})
export class WorkspaceListComponent implements OnInit {
  private readonly workspacesApi = inject(WorkspacesApiService);

  workspaces: WorkspaceSummary[] = [];
  isLoading = signal(false);
  errorMessage = signal('');

  constructor() {
  }

  ngOnInit(): void {
    this.loadWorkspaces();
  }

  loadWorkspaces(): void {
    this.isLoading.set(true)
    this.errorMessage.set('')

    this.workspacesApi.getWorkspaces().subscribe({
      next: (workspaces) => {
        this.workspaces = workspaces;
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
      return 'You do not have permission to view workspaces.';
    }

    return 'Failed to load workspaces. Try again in a moment.';
  }
}
