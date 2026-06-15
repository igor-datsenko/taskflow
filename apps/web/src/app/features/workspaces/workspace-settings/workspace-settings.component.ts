import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { UpdateWorkspaceRequest, Workspace } from '../../../core/models';
import { ConfirmDialogService } from '../../../shared/services/confirm-dialog.service';
import { NotificationService } from '../../../shared/services/notification.service';

@Component({
  selector: 'tf-workspace-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './workspace-settings.component.html',
  styleUrl: './workspace-settings.component.css',
})
export class WorkspaceSettingsComponent implements  OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  workspace = signal<Workspace | null>(null);
  workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  isLoading = signal(false);
  isSaving = signal(false);
  isDeleting = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  deleteConfirmation = '';

  constructor() {}

  ngOnInit() {
    this.loadWorkspace();
  }

  get canEdit(): boolean {
    return this.workspace()?.currentUserRole === 'OWNER' || this.workspace()?.currentUserRole === 'ADMIN';
  }

  get canDelete(): boolean {
    return this.workspace()?.currentUserRole === 'OWNER';
  }

  loadWorkspace(): void {
    this.isLoading.set(false);
    this.errorMessage.set('');

    this.workspacesApi.getWorkspace(this.workspaceId).subscribe({
      next: (workspace) => {
        this.workspace.set(workspace);
        this.form.patchValue({
          name: workspace.name,
          description: workspace.description ?? '',
        });
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load'));
        this.isLoading.set(false);
      },
    });
  }

  save(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (!this.canEdit) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.workspacesApi.updateWorkspace(this.workspaceId, this.toPayload()).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: (workspace) => {
        this.workspace.set(workspace);
        this.successMessage.set('Workspace settings saved.');
        this.notifications.success('Workspace settings saved.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'save'));
        this.notifications.error(this.errorMessage());
      },
    });
  }

  deleteWorkspace(): void {
    this.errorMessage.set('');

    const workspace = this.workspace();

    if (!workspace || !this.canDelete || this.deleteConfirmation !== workspace.name) {
      this.errorMessage.set('Type the workspace name to confirm deletion.');
      return;
    }

    this.confirmDialog.confirm({
      title: 'Delete workspace?',
      message: `This permanently deletes ${workspace.name}. This action cannot be undone.`,
      confirmLabel: 'Delete workspace',
      destructive: true,
    }).subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      this.isDeleting.set(true);
      this.workspacesApi.deleteWorkspace(workspace.id).pipe(
        finalize(() => {
          this.isDeleting.set(false);
        }),
      ).subscribe({
        next: () => {
          this.notifications.success('Workspace deleted.');
          void this.router.navigate(['/workspaces']);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.toErrorMessage(error, 'delete'));
          this.notifications.error(this.errorMessage());
        },
      });
    });
  }

  private toPayload(): UpdateWorkspaceRequest {
    const value = this.form.getRawValue();

    return {
      name: value.name.trim(),
      description: value.description.trim(),
    };
  }

  private toErrorMessage(error: unknown, action: 'load' | 'save' | 'delete'): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to edit this workspace.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'A workspace with this name already exists. Try a different name.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Workspace not found.';
    }

    return `Failed to ${action} workspace. Try again in a moment.`;
  }
}
