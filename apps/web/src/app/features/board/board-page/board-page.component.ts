import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { BoardsApiService } from '../../../core/api/boards-api.service';
import { ProjectsApiService } from '../../../core/api/projects-api.service';
import { SprintsApiService } from '../../../core/api/sprints-api.service';
import { TaskStatusesApiService } from '../../../core/api/task-statuses-api.service';
import { TasksApiService } from '../../../core/api/tasks-api.service';
import { WorkspacesApiService } from '../../../core/api/workspaces-api.service';
import type {
  AssignableProjectMember,
  Board,
  CreateTaskRequest,
  Project,
  ProjectMember,
  Sprint,
  Task,
  TaskFilters,
  TaskStatus,
  WorkspaceMember,
} from '../../../core/models';
import { TaskCardComponent } from '../task-card/task-card.component';
import { TaskCreateComponent } from '../task-create/task-create.component';
import { TaskFiltersComponent } from '../task-filters/task-filters.component';

type BoardTaskView = 'ALL' | 'BACKLOG' | 'ACTIVE_SPRINT' | 'SELECTED_SPRINT';

@Component({
  selector: 'tf-board-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TaskCardComponent, TaskCreateComponent, TaskFiltersComponent],
  templateUrl: './board-page.component.html',
  styleUrl: './board-page.component.css',
})
export class BoardPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly boardsApi = inject(BoardsApiService);
  private readonly projectsApi = inject(ProjectsApiService);
  private readonly sprintsApi = inject(SprintsApiService);
  private readonly statusesApi = inject(TaskStatusesApiService);
  private readonly tasksApi = inject(TasksApiService);
  private readonly workspacesApi = inject(WorkspacesApiService);

  readonly workspaceId = this.route.snapshot.paramMap.get('workspaceId') ?? '';
  readonly projectId = this.route.snapshot.paramMap.get('projectId') ?? '';

  project = signal<Project | null>(null);
  boards = signal<Board[]>([]);
  statuses = signal<TaskStatus[]>([]);
  sprints = signal<Sprint[]>([]);
  tasks = signal<Task[]>([]);
  projectMembers = signal<ProjectMember[]>([]);
  workspaceMembers = signal<WorkspaceMember[]>([]);
  filters = signal<TaskFilters>({});
  selectedBoardId = signal('');
  selectedSprintId = signal(this.route.snapshot.queryParamMap.get('sprintId') ?? '');
  taskView = signal<BoardTaskView>(this.route.snapshot.queryParamMap.get('sprintId') ? 'SELECTED_SPRINT' : 'ALL');
  isLoading = signal(false);
  isCreating = signal(false);
  isCreateOpen = signal(false);
  busyTaskId = signal<string | null>(null);
  errorMessage = signal('');
  successMessage = signal('');

  currentBoard = computed(() => {
    const selectedBoardId = this.selectedBoardId();

    return this.boards().find((board) => board.id === selectedBoardId)
      ?? this.boards().find((board) => board.isDefault)
      ?? this.boards()[0]
      ?? null;
  });
  activeSprint = computed(() => this.sprints().find((sprint) => sprint.status === 'ACTIVE') ?? null);
  selectableSprints = computed(() => this.sprints().filter((sprint) => sprint.status === 'PLANNED' || sprint.status === 'ACTIVE'));
  visibleTasks = computed(() => {
    const taskView = this.taskView();

    if (taskView === 'BACKLOG') return this.tasks().filter((task) => !task.sprint);
    if (taskView === 'ACTIVE_SPRINT') {
      const activeSprintId = this.activeSprint()?.id;

      return activeSprintId ? this.tasks().filter((task) => task.sprint?.id === activeSprintId) : [];
    }
    if (taskView === 'SELECTED_SPRINT') {
      const selectedSprintId = this.selectedSprintId();

      return selectedSprintId ? this.tasks().filter((task) => task.sprint?.id === selectedSprintId) : [];
    }

    return this.tasks();
  });
  canManageTasks = computed(() => {
    const role = this.project()?.currentUserRole;

    return role === 'OWNER' || role === 'EDITOR';
  });
  assignableMembers = computed(() => this.toAssignableMembers(this.projectMembers(), this.workspaceMembers()));

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    forkJoin({
      project: this.projectsApi.getProject(this.workspaceId, this.projectId),
      boards: this.boardsApi.getBoards(this.workspaceId, this.projectId),
      statuses: this.statusesApi.getStatuses(this.workspaceId, this.projectId),
      sprints: this.sprintsApi.getSprints(this.workspaceId, this.projectId),
      tasks: this.tasksApi.getTasks(this.workspaceId, this.projectId, this.filters()),
      projectMembers: this.projectsApi.getProjectMembers(this.workspaceId, this.projectId),
      workspaceMembers: this.workspacesApi.getMembers(this.workspaceId),
    }).subscribe({
      next: ({ project, boards, statuses, sprints, tasks, projectMembers, workspaceMembers }) => {
        this.project.set(project);
        this.boards.set(boards);
        this.selectedBoardId.set(this.selectedBoardId() || boards.find((board) => board.isDefault)?.id || boards[0]?.id || '');
        this.statuses.set([...statuses].sort((left, right) => left.order - right.order));
        this.sprints.set(sprints);
        this.tasks.set(tasks);
        this.projectMembers.set(projectMembers);
        this.workspaceMembers.set(workspaceMembers);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load board'));
        this.isLoading.set(false);
      },
    });
  }

  tasksForStatus(statusId: string): Task[] {
    return this.visibleTasks()
      .filter((task) => task.status.id === statusId)
      .sort((left, right) => left.position - right.position);
  }

  createTask(payload: CreateTaskRequest): void {
    if (!this.canManageTasks()) return;

    this.isCreating.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tasksApi.createTask(this.workspaceId, this.projectId, payload).pipe(
      finalize(() => {
        this.isCreating.set(false);
      }),
    ).subscribe({
      next: (task) => {
        this.tasks.set([...this.tasks(), task]);
        this.successMessage.set('Task created.');
        this.isCreateOpen.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'create task'));
      },
    });
  }

  moveTask(task: Task, statusId: string): void {
    if (!this.canManageTasks() || task.status.id === statusId) return;

    const position = this.tasksForStatus(statusId).length;
    this.busyTaskId.set(task.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.tasksApi.moveTask(this.workspaceId, this.projectId, task.id, { statusId, position }).subscribe({
      next: (updatedTask) => {
        this.tasks.set(this.tasks().map((candidate) => candidate.id === updatedTask.id ? updatedTask : candidate));
        this.successMessage.set('Task moved.');
        this.busyTaskId.set(null);
        this.reloadTasks();
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'move task'));
        this.busyTaskId.set(null);
      },
    });
  }

  applyFilters(filters: TaskFilters): void {
    const nextFilters: TaskFilters = {
      assigneeId: filters.assigneeId,
      includeArchived: filters.includeArchived,
      priority: filters.priority,
      search: filters.search,
      statusId: filters.statusId,
    };
    this.filters.set(nextFilters);
    this.reloadTasks();
  }

  setTaskView(taskView: BoardTaskView): void {
    this.taskView.set(taskView);
    this.reloadTasks();
  }

  selectSprint(sprintId: string): void {
    this.selectedSprintId.set(sprintId);
    this.taskView.set(sprintId ? 'SELECTED_SPRINT' : 'ALL');
    this.reloadTasks();
  }

  private reloadTasks(): void {
    this.tasksApi.getTasks(this.workspaceId, this.projectId, this.taskRequestFilters()).subscribe({
      next: (tasks) => {
        this.tasks.set(tasks);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.toErrorMessage(error, 'load tasks'));
      },
    });
  }

  private taskRequestFilters(): TaskFilters {
    const filters = { ...this.filters() };

    if (this.taskView() === 'ACTIVE_SPRINT') {
      const activeSprintId = this.activeSprint()?.id;
      if (activeSprintId) return { ...filters, sprintId: activeSprintId };
    }

    if (this.taskView() === 'SELECTED_SPRINT' && this.selectedSprintId()) {
      return { ...filters, sprintId: this.selectedSprintId() };
    }

    return filters;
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
      return 'You do not have permission to manage tasks in this project.';
    }

    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'Project, board, status, sprint, or task not found.';
    }

    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Check the task fields and filters.';
    }

    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'Task operation conflicts with the current project state.';
    }

    return `Failed to ${action}. Try again in a moment.`;
  }
}
