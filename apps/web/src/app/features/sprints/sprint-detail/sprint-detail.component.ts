import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import { TasksApiService } from '../../../core/api/tasks-api.service';
import type { Project, Sprint, Task } from '../../../core/models';

@Component({
  selector: 'tf-sprint-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sprint-detail.component.html',
  styleUrl: './sprint-detail.component.css',
})
export class SprintDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);
  private readonly tasksApi = inject(TasksApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly sprintId = this.route.snapshot.paramMap.get('sprintId') ?? '';

  project = signal<Project | null>(null);
  sprint = signal<Sprint | null>(null);
  tasks = signal<Task[]>([]);
  isLoading = signal(false);
  isActing = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  canManageSprints = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });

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
      tasks: this.tasksApi.getTasks(this.workspaceId, this.projectId, { sprintId: this.sprintId }),
    }).subscribe({
      next: ({ project, sprint, tasks }) => {
        this.project.set(project);
        this.sprint.set(sprint);
        this.tasks.set(tasks);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load sprint'));
        this.isLoading.set(false);
      },
    });
  }

  start(): void {
    const sprint = this.sprint();
    if (!this.canManageSprints() || !sprint || sprint.status !== 'PLANNED') return;
    this.runAction('start sprint', () => this.sprintsApi.startSprint(this.workspaceId, this.projectId, sprint.id));
  }

  complete(): void {
    const sprint = this.sprint();
    if (!this.canManageSprints() || !sprint || sprint.status !== 'ACTIVE') return;
    this.runAction('complete sprint', () => this.sprintsApi.completeSprint(this.workspaceId, this.projectId, sprint.id));
  }

  cancel(): void {
    const sprint = this.sprint();
    if (!this.canManageSprints() || !sprint || sprint.status === 'COMPLETED' || sprint.status === 'CANCELLED') return;

    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.sprintsApi.cancelSprint(this.workspaceId, this.projectId, sprint.id).pipe(
      finalize(() => {
        this.isActing.set(false);
      }),
    ).subscribe({
      next: () => {
        this.sprint.set({ ...sprint, status: 'CANCELLED' });
        this.successMessage.set('Sprint cancelled.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'cancel sprint'));
      },
    });
  }

  openBoardForSprint(): void {
    void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'board'], {
      queryParams: { sprintId: this.sprintId },
    });
  }

  private runAction(action: string, request: () => ReturnType<SprintsApiService['startSprint']>): void {
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    request().pipe(
      finalize(() => {
        this.isActing.set(false);
      }),
    ).subscribe({
      next: (sprint) => {
        this.sprint.set(sprint);
        this.successMessage.set(action === 'start sprint' ? 'Sprint started.' : 'Sprint completed.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, action));
      },
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) return 'You do not have permission to manage sprints.';
    if (error instanceof HttpErrorResponse && error.status === 404) return 'Project or sprint not found.';
    if (error instanceof HttpErrorResponse && error.status === 400) return 'Check the sprint fields and try again.';
    if (error instanceof HttpErrorResponse && error.status === 409) return 'Only one active sprint is allowed.';

    return `Failed to ${action}. Try again in a moment.`;
  }
}
