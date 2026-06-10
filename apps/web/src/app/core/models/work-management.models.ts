import type { ProjectMember, ProjectRole } from './project.models';

export type BoardType = 'KANBAN' | 'SCRUM' | 'ROADMAP' | 'BACKLOG';
export type SprintStatus = 'PLANNED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface Board {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  type: BoardType;
  isDefault: boolean;
  isArchived: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBoardRequest {
  name: string;
  description?: string;
  type: BoardType;
  isDefault?: boolean;
}

export interface UpdateBoardRequest {
  name?: string;
  description?: string;
  type?: BoardType;
  isArchived?: boolean;
}

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string | null;
  status: SprintStatus;
  startDate: string | null;
  endDate: string | null;
  completedAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSprintRequest {
  name: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
}

export interface UpdateSprintRequest {
  name?: string;
  goal?: string;
  status?: SprintStatus;
  startDate?: string;
  endDate?: string;
}

export interface TaskStatus {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  order: number;
  isDefault: boolean;
  isFinal: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TaskUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
}

export interface TaskAssignee {
  id: string;
  user: TaskUser;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  position: number;
  dueDate: string | null;
  status: Omit<TaskStatus, 'projectId' | 'createdAt' | 'updatedAt'>;
  sprint: Pick<Sprint, 'id' | 'name' | 'status'> | null;
  assignees: TaskAssignee[];
  createdBy: TaskUser;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  statusId?: string;
  sprintId?: string;
  priority?: TaskPriority;
  dueDate?: string;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  statusId?: string;
  sprintId?: string | null;
  priority?: TaskPriority;
  dueDate?: string;
}

export interface MoveTaskRequest {
  statusId: string;
  position: number;
}

export interface AssignTaskRequest {
  userId: string;
}

export interface TaskFilters {
  statusId?: string;
  sprintId?: string;
  assigneeId?: string;
  priority?: TaskPriority;
  search?: string;
  includeArchived?: boolean;
}

export type ProjectTaskPermission = Extract<ProjectRole, 'OWNER' | 'EDITOR'>;
export type AssignableProjectMember = ProjectMember & { userId: string };
