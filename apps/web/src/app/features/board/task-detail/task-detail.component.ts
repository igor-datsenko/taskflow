import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import { TaskStatusesApiService } from '../../../core/api/task-statuses-api.service';
import { TasksApiService } from '../../../core/api/tasks-api.service';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type {
  AssignableProjectMember,
  Project,
  ProjectMember,
  Sprint,
  Task,
  TaskStatus,
  UpdateTaskRequest,
  WorkspaceMember,
} from '../../../core/models';
import { TaskEditComponent } from '../task-edit/task-edit.component';

@Component({
  selector: 'tf-task-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TaskEditComponent],
  templateUrl: './task-detail.component.html',
  styleUrl: './task-detail.component.css',
})
export class TaskDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);
  private readonly statusesApi = inject(TaskStatusesApiService);
  private readonly tasksApi = inject(TasksApiService);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';
  readonly taskId = this.route.snapshot.paramMap.get('taskId') ?? '';

  project = signal<Project | null>(null);
  task = signal<Task | null>(null);
  statuses = signal<TaskStatus[]>([]);
  sprints = signal<Sprint[]>([]);
  projectMembers = signal<ProjectMember[]>([]);
  workspaceMembers = signal<WorkspaceMember[]>([]);
  selectedAssigneeId = '';
  isLoading = signal(false);
  isEditing = signal(false);
  isSaving = signal(false);
  isArchiving = signal(false);
  isAssigning = signal(false);
  busyAssigneeId = signal<string | null>(null);
  errorMessage = signal('');
  successMessage = signal('');

  canManageTasks = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  assignableMembers = computed(() => this.toAssignableMembers(this.projectMembers(), this.workspaceMembers()));
  unassignedMembers = computed(() => {
    const assignedUserIds = new Set(this.task()?.assignees.map((assignee) => assignee.user.id) ?? []);

    return this.assignableMembers().filter((member) => !assignedUserIds.has(member.userId));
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
      task: this.tasksApi.getTask(this.workspaceId, this.projectId, this.taskId),
      statuses: this.statusesApi.getStatuses(this.workspaceId, this.projectId),
      sprints: this.sprintsApi.getSprints(this.workspaceId, this.projectId),
      projectMembers: this.projectsApi.getProjectMembers(this.workspaceId, this.projectId),
      workspaceMembers: this.workspacesApi.getMembers(this.workspaceId),
    }).subscribe({
      next: ({ project, task, statuses, sprints, projectMembers, workspaceMembers }) => {
        this.project.set(project);
        this.task.set(task);
        this.statuses.set([...statuses].sort((left, right) => left.order - right.order));
        this.sprints.set(sprints);
        this.projectMembers.set(projectMembers);
        this.workspaceMembers.set(workspaceMembers);
        this.selectedAssigneeId = this.unassignedMembers()[0]?.userId ?? '';
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load task'));
        this.isLoading.set(false);
      },
    });
  }

  saveTask(payload: UpdateTaskRequest): void {
    if (!this.canManageTasks()) return;

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tasksApi.updateTask(this.workspaceId, this.projectId, this.taskId, payload).pipe(
      finalize(() => {
        this.isSaving.set(false);
      }),
    ).subscribe({
      next: (task) => {
        this.task.set(task);
        this.isEditing.set(false);
        this.successMessage.set('Task updated.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'update task'));
      },
    });
  }

  archiveTask(): void {
    if (!this.canManageTasks()) return;

    this.isArchiving.set(true);
    this.errorMessage.set('');

    this.tasksApi.archiveTask(this.workspaceId, this.projectId, this.taskId).pipe(
      finalize(() => {
        this.isArchiving.set(false);
      }),
    ).subscribe({
      next: () => {
        void this.router.navigate(['/workspaces', this.workspaceId, 'projects', this.projectId, 'board']);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'archive task'));
      },
    });
  }

  addAssignee(): void {
    if (!this.canManageTasks() || !this.selectedAssigneeId) return;

    this.isAssigning.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tasksApi.addAssignee(this.workspaceId, this.projectId, this.taskId, { userId: this.selectedAssigneeId }).pipe(
      finalize(() => {
        this.isAssigning.set(false);
      }),
    ).subscribe({
      next: (task) => {
        this.task.set(task);
        this.selectedAssigneeId = this.unassignedMembers()[0]?.userId ?? '';
        this.successMessage.set('Assignee added.');
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'assign task'));
      },
    });
  }

  removeAssignee(userId: string): void {
    if (!this.canManageTasks()) return;

    this.busyAssigneeId.set(userId);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tasksApi.removeAssignee(this.workspaceId, this.projectId, this.taskId, userId).subscribe({
      next: () => {
        const task = this.task();
        if (task) {
          this.task.set({ ...task, assignees: task.assignees.filter((assignee) => assignee.user.id !== userId) });
        }
        this.successMessage.set('Assignee removed.');
        this.busyAssigneeId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'remove assignee'));
        this.busyAssigneeId.set(null);
      },
    });
  }

  private toAssignableMembers(projectMembers: ProjectMember[], workspaceMembers: WorkspaceMember[]): AssignableProjectMember[] {
    const projectMemberByEmail = new Map(projectMembers.map((member) => [member.email, member]));

    return workspaceMembers.flatMap((workspaceMember) => {
      const projectMember = projectMemberByEmail.get(workspaceMember.email);

      return projectMember ? [{ ...projectMember, userId: workspaceMember.userId }] : [];
    });
  }

  private toErrorMessage(error: unknown, action: string): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'You do not have permission to manage this task.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Task, project, status, sprint, or assignee not found.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the task fields and try again.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'This user is already assigned to the task.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
