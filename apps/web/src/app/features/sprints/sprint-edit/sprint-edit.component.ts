import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import type { Project, Sprint, UpdateSprintRequest } from '../../../core/models';

@Component({
  selector: 'tf-sprint-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './sprint-edit.component.html',
  styleUrl: './sprint-edit.component.css',
})
export class SprintEditComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly sprintId = this.route.snapshot.paramMap.get('sprintId') ?? '';

  project = signal<Project | null>(null);
  sprint = signal<Sprint | null>(null);
  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  canManageSprints = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  isReadOnlySprint = computed(() => {
    const status = this.sprint()?.status;

    return status === 'COMPLETED' || status === 'CANCELLED';
  });

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    goal: ['', [Validators.maxLength(1000)]],
    startDate: [''],
    endDate: [''],
  }, { validators: [this.dateRangeValidator] });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      sprint: this.sprintsApi.getSprint(this.workspaceId, this.projectId, this.sprintId),
    }).subscribe({
      next: ({ project, sprint }) => {
        this.project.set(project);
        this.sprint.set(sprint);
        this.form.patchValue({
          name: sprint.name,
          goal: sprint.goal ?? '',
          startDate: sprint.startDate ? this.toDateTimeLocal(sprint.startDate) : '',
          endDate: sprint.endDate ? this.toDateTimeLocal(sprint.endDate) : '',
        });
        if (project.currentUserRole === 'VIEWER' || sprint.status === 'COMPLETED' || sprint.status === 'CANCELLED') this.form.disable();
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load sprint'));
        this.isLoading.set(false);
      },
    });
  }

  submit(): void {
    if (!this.canManageSprints() || this.isReadOnlySprint()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const payload: UpdateSprintRequest = {
      name: value.name.trim(),
      goal: value.goal.trim(),
      startDate: value.startDate ? new Date(value.startDate).toISOString() : undefined,
      endDate: value.endDate ? new Date(value.endDate).toISOString() : undefined,
    };

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.sprintsApi.updateSprint(this.workspaceId, this.projectId, this.sprintId, payload).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: (sprint) => {
        this.sprint.set(sprint);
        this.successMessage.set('Sprint saved.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'update sprint'));
      },
    });
  }

  openSprint(): void {
    void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'sprints', this.sprintId]);
  }

  private dateRangeValidator(control: AbstractControl): ValidationErrors | null {
    const startDate = control.get('startDate')?.value as string | undefined;
    const endDate = control.get('endDate')?.value as string | undefined;

    if (!startDate || !endDate) return null;

    return new Date(endDate).getTime() < new Date(startDate).getTime() ? { dateRange: true } : null;
  }

  private toDateTimeLocal(value: string): string {
    const date = new Date(value);
    const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

    return offsetDate.toISOString().slice(0, 16);
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage sprints.';
    if (error instanceof HttpErrorResponse && error.status === 404) return 'Project or sprint not found.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the sprint fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'Only one active sprint is allowed.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
