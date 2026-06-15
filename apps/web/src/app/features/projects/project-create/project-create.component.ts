import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, of, switchMap } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { CreateProjectRequest, UpdateProjectRequest } from '../../../core/models';
import { NotificationService } from '../../../shared/services/notification.service';
import { ButtonComponent } from '../../../shared/ui/button/button.component';
import { CardComponent } from '../../../shared/ui/card/card.component';
import { PageHeaderComponent } from '../../../shared/ui/page-header/page-header.component';

@Component({
  selector: 'tf-project-create',
  standalone: true,
  imports: [ButtonComponent, CardComponent, CommonModule, MatFormFieldModule, MatInputModule, PageHeaderComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './project-create.component.html',
  styleUrl: './project-create.component.css',
})
export class ProjectCreateComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectsApi = inject(ProjectsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    key: ['', [Validators.required, Validators.maxLength(15), Validators.pattern(/^[A-Z0-9_]+$/)]],
    description: ['', [Validators.maxLength(1000)]],
    color: [''],
    icon: [''],
  });

  errorMessage = signal('');
  isSubmitting = signal(false);

  normalizeKey(): void {
    const key = this.form.controls.key.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    this.form.controls.key.setValue(key, { emitEvent: false });
  }

  submit(): void {
    this.errorMessage.set('');
    this.normalizeKey();

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const metadata = this.toMetadataPayload();
    this.isSubmitting.set(true);
    this.projectsApi.createProject(this.workspaceId, this.toCreatePayload()).pipe(
      switchMap((createdProject) => {
        if (!metadata) {
          return of(createdProject);
        }

        return this.projectsApi.updateProject(this.workspaceId, createdProject.id, metadata);
      }),
      finalize(() => {
        this.isSubmitting.set(false);
      }),
    ).subscribe({
      next: (project) => {
        this.notifications.success('Project created.');
        void this.router.navigate(['/workspaces', this.workspaceId, 'projects', project.id]);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error));
        this.notifications.error(this.errorMessage());
      },
    });
  }

  private toCreatePayload(): CreateProjectRequest {
    const value = this.form.getRawValue();
    const description = value.description.trim();
    const payload: CreateProjectRequest = {
      name: value.name.trim(),
      key: value.key.trim().toUpperCase(),
    };

    if (description) {
      payload.description = description;
    }

    return payload;
  }

  private toMetadataPayload(): UpdateProjectRequest | null {
    const value = this.form.getRawValue();
    const color = value.color.trim();
    const icon = value.icon.trim();
    const payload: UpdateProjectRequest = {};

    if (color) {
      payload.color = color;
    }

    if (icon) {
      payload.icon = icon;
    }

    return color || icon ? payload : null;
  }

  private toErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'A project with this key already exists in the workspace.';
    }

    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to create projects in this workspace.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the project name, key, and description.';
    }

    return 'Failed to create project. Try again in a moment.';
  }
}
