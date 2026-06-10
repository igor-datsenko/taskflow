import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import type { CreateSprintRequest, Project } from '../../../core/models';

@Component({
  selector: 'tf-sprint-create',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './sprint-create.component.html',
  styleUrl: './sprint-create.component.css',
})
export class SprintCreateComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal('');
  canManageSprints = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    goal: ['', [Validators.maxLength(1000)]],
    startDate: [''],
    endDate: [''],
  }, { validators: [this.dateRangeValidator] });

  ngOnInit(): void {
    this.loadProject();
  }

  loadProject(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.projectsApi.getProject(this.workspaceId, this.projectId).subscribe({
      next: (project) => {
        this.project.set(project);
        if (project.currentUserRole === 'VIEWER') this.form.disable();
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load project'));
        this.isLoading.set(false);
      },
    });
  }

  submit(): void {
    if (!this.canManageSprints()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: CreateSprintRequest = {
      name: value.name.trim(),
      goal: value.goal.trim() || undefined,
      startDate: value.startDate ? new Date(value.startDate).toISOString() : undefined,
      endDate: value.endDate ? new Date(value.endDate).toISOString() : undefined,
    };

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.sprintsApi.createSprint(this.workspaceId, this.projectId, payload).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: () => {
        void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'sprints']);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'create sprint'));
      },
    });
  }

  private dateRangeValidator(control: AbstractControl): ValidationErrors | null {
    const startDate = control.get('startDate')?.value as string | undefined;
    const endDate = control.get('endDate')?.value as string | undefined;

    if (!startDate || !endDate) return null;

    return new Date(endDate).getTime() < new Date(startDate).getTime() ? { dateRange: true } : null;
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage sprints.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the sprint fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'Only one active sprint is allowed.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
