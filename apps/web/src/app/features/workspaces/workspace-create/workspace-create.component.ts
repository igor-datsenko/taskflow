import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type { CreateWorkspaceRequest } from '../../../core/models';
import { NotificationService } from '../../../shared/services/notification.service';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';

@Component({
  selector: 'tf-workspace-create',
  standalone: true,
  imports: [ButtonComponent, CardComponent, CommonModule, MatFormFieldModule, MatInputModule, PageHeaderComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './workspace-create.component.html',
  styleUrl: './workspace-create.component.css',
})
export class WorkspaceCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
  });

  errorMessage = signal('');
  isSubmitting = signal(false);

  submit(): void {
    this.errorMessage.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.workspacesApi.createWorkspace(this.toPayload()).pipe(
      finalize(() => {
        this.isSubmitting.set(false);
      }),
    ).subscribe({
      next: (workspace) => {
        this.notifications.success('Workspace created.');
        void this.router.navigate(['/workspaces', workspace.id]);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.notifications.error(this.errorMessage());
      },
    });
  }

  private toPayload(): CreateWorkspaceRequest {
    const value = this.form.getRawValue();
    const description = value.description.trim();
    const payload: CreateWorkspaceRequest = { name: value.name.trim() };

    if (description) {
      payload.description = description;
    }

    return payload;
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'A workspace with this name already exists. Try a different name.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the workspace name and description.';
    }

    return 'Failed to create workspace. Try again in a moment.';
  }
}
