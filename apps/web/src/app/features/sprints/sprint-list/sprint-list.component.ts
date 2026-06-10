import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import type { Project, Sprint, SprintStatus } from '../../../core/models';

@Component({
  selector: 'tf-sprint-list',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sprint-list.component.html',
  styleUrl: './sprint-list.component.css',
})
export class SprintListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  sprints = signal<Sprint[]>([]);
  isLoading = signal(false);
  busySprintId = signal<string | null>(null);
  errorMessage = signal('');
  successMessage = signal('');

  canManageSprints = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  activeSprints = computed(() => this.sprintsByStatus('ACTIVE'));
  plannedSprints = computed(() => this.sprintsByStatus('PLANNED'));
  completedSprints = computed(() => this.sprintsByStatus('COMPLETED'));
  cancelledSprints = computed(() => this.sprintsByStatus('CANCELLED'));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      sprints: this.sprintsApi.getSprints(this.workspaceId, this.projectId),
    }).subscribe({
      next: ({ project, sprints }) => {
        this.project.set(project);
        this.sprints.set(sprints);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load sprints'));
        this.isLoading.set(false);
      },
    });
  }

  start(sprint: Sprint): void {
    if (!this.canManageSprints() || sprint.status !== 'PLANNED') return;
    this.runSprintAction(sprint.id, 'start sprint', () => this.sprintsApi.startSprint(this.workspaceId, this.projectId, sprint.id));
  }

  complete(sprint: Sprint): void {
    if (!this.canManageSprints() || sprint.status !== 'ACTIVE') return;
    this.runSprintAction(sprint.id, 'complete sprint', () => this.sprintsApi.completeSprint(this.workspaceId, this.projectId, sprint.id));
  }

  cancel(sprint: Sprint): void {
    if (!this.canManageSprints() || sprint.status === 'COMPLETED' || sprint.status === 'CANCELLED') return;

    this.busySprintId.set(sprint.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.sprintsApi.cancelSprint(this.workspaceId, this.projectId, sprint.id).pipe(
      finalize(() => {
        this.busySprintId.set(null);
      }),
    ).subscribe({
      next: () => {
        this.sprints.set(this.sprints().map((candidate) => candidate.id === sprint.id ? { ...candidate, status: 'CANCELLED' } : candidate));
        this.successMessage.set('Sprint cancelled.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'cancel sprint'));
      },
    });
  }

  private runSprintAction(sprintId: string, action: string, request: () => ReturnType<SprintsApiService['startSprint']>): void {
    this.busySprintId.set(sprintId);
    this.errorMessage.set('');
    this.successMessage.set('');

    request().pipe(
      finalize(() => {
        this.busySprintId.set(null);
      }),
    ).subscribe({
      next: (updatedSprint) => {
        this.sprints.set(this.sprints().map((candidate) => candidate.id === updatedSprint.id ? updatedSprint : candidate));
        this.successMessage.set(action === 'start sprint' ? 'Sprint started.' : 'Sprint completed.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, action));
      },
    });
  }

  private sprintsByStatus(status: SprintStatus): Sprint[] {
    return this.sprints()
      .filter((sprint) => sprint.status === status)
      .sort((left, right) => (left.startDate ?? left.createdAt).localeCompare(right.startDate ?? right.createdAt));
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage sprints.';
    if (error instanceof HttpErrorResponse && error.status === 404) return 'Project or sprint not found.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the sprint fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'Only one active sprint is allowed.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
