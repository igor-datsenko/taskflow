import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import type { Project, UpdateProjectRequest } from '../../../core/models';
import { ConfirmDialogService } from '../../../shared/services/confirm-dialog.service';
import { NotificationService } from '../../../shared/services/notification.service';

@Component({
  selector: 'tf-project-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './project-settings.component.html',
  styleUrl: './project-settings.component.css',
})
export class ProjectSettingsComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectsApi = inject(ProjectsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    description: ['', [Validators.maxLength(1000)]],
    color: [''],
    icon: [''],
  });

  project = signal<Project | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  isArchiving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  archiveConfirmation = '';

  ngOnInit(): void {
    this.loadProject();
  }

  get canEdit(): boolean {
    return this.project()?.currentUserRole === 'OWNER' || this.project()?.currentUserRole === 'EDITOR';
  }

  get canArchive(): boolean {
    return this.project()?.currentUserRole === 'OWNER';
  }

  loadProject(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.projectsApi.getProject(this.workspaceId, this.projectId).subscribe({
      next: (project) => {
        this.project.set(project);
        this.form.patchValue({
          name: project.name,
          description: project.description ?? '',
          color: project.color ?? '',
          icon: project.icon ?? '',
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
    this.projectsApi.updateProject(this.workspaceId, this.projectId, this.toPayload()).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: (project) => {
        this.project.set(project);
        this.successMessage.set('Project settings saved.');
        this.notifications.success('Project settings saved.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'save'));
        this.notifications.error(this.errorMessage());
      },
    });
  }

  archiveProject(): void {
    this.errorMessage.set('');
    const project = this.project();

    if (!project || !this.canArchive || this.archiveConfirmation !== project.key) {
      this.errorMessage.set('Type the project key to confirm archiving.');
      return;
    }

    this.confirmDialog.confirm({
      title: 'Archive project?',
      message: `This archives ${project.name} and removes it from active work.`,
      confirmLabel: 'Archive project',
      destructive: true,
    }).subscribe((confirmed) => {
      if (!confirmed) {
        return;
      }

      this.isArchiving.set(true);
      this.projectsApi.archiveProject(this.workspaceId, project.id).pipe(
        finalize(() => {
          this.isArchiving.set(false);
        }),
      ).subscribe({
        next: () => {
          this.notifications.success('Project archived.');
          void this.router.navigate(['/workspaces', this.workspaceId, 'projects']);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.toErrorMessage(error, 'archive'));
          this.notifications.error(this.errorMessage());
        },
      });
    });
  }

  private toPayload(): UpdateProjectRequest {
    const value = this.form.getRawValue();

    return {
      name: value.name.trim(),
      description: value.description.trim(),
      color: value.color.trim(),
      icon: value.icon.trim(),
    };
  }

  private toErrorMessage(error: unknown, action: 'load' | 'save' | 'archive'): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return action === 'archive'
        ? 'Only project owners can archive this project.'
        : 'You do not have permission to edit this project.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Project not found.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the project fields and try again.';
    }

    return `Failed to ${action} project. Try again in a moment.`;
  }
}
