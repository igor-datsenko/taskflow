import { ConflictException, ForbiddenException } from '@nestjs/common';
import { TaskPriority, type Project, type ProjectMember, type TaskStatus, type UserRole } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { ProjectMemberWithProject } from '../projects/projects.repository';
import type { TaskWithRelations } from './tasks.repository';
import type { TasksRepository } from './tasks.repository';
import { TasksService } from './tasks.service';

const createdAt = new Date('2026-06-08T12:00:00.000Z');
const updatedAt = new Date('2026-06-08T12:15:00.000Z');

type MockTasksRepository = Pick<
  TasksRepository,
  | 'archiveTask'
  | 'countActiveTasksInStatus'
  | 'createAssignee'
  | 'createTask'
  | 'deleteAssignee'
  | 'findDefaultStatus'
  | 'findProjectById'
  | 'findProjectMember'
  | 'findProjectMembership'
  | 'findSprintById'
  | 'findStatusById'
  | 'findTaskById'
  | 'isUniqueError'
  | 'listTasks'
  | 'moveTask'
  | 'updateTask'
>;

function createRepositoryMock(): jest.Mocked<MockTasksRepository> {
  return {
    archiveTask: jest.fn(),
    countActiveTasksInStatus: jest.fn(),
    createAssignee: jest.fn(),
    createTask: jest.fn(),
    deleteAssignee: jest.fn(),
    findDefaultStatus: jest.fn(),
    findProjectById: jest.fn(),
    findProjectMember: jest.fn(),
    findProjectMembership: jest.fn(),
    findSprintById: jest.fn(),
    findStatusById: jest.fn(),
    findTaskById: jest.fn(),
    isUniqueError: jest.fn(),
    listTasks: jest.fn(),
    moveTask: jest.fn(),
    updateTask: jest.fn(),
  };
}

function createCurrentUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return { id: 'user-1', email: 'owner@example.com', role: 'MEMBER' as UserRole, ...overrides };
}

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    workspaceId: 'workspace-1',
    name: 'TaskFlow Platform',
    key: 'TASKFLOW',
    description: null,
    color: null,
    icon: null,
    isArchived: false,
    createdById: 'user-1',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createMembership(role: ProjectMember['role']): ProjectMemberWithProject {
  return {
    id: 'project-member-1',
    projectId: 'project-1',
    userId: 'user-1',
    role,
    createdAt,
    updatedAt,
    project: { ...createProject(), _count: { members: 1 } },
  };
}

function createProjectMember(overrides: Partial<ProjectMember> = {}): ProjectMember {
  return {
    id: 'project-member-2',
    projectId: 'project-1',
    userId: 'assignee-1',
    role: 'EDITOR',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createStatus(overrides: Partial<TaskStatus> = {}): TaskStatus {
  return {
    id: 'status-1',
    projectId: 'project-1',
    name: 'To Do',
    color: null,
    order: 0,
    isDefault: true,
    isFinal: false,
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createTask(overrides: Partial<TaskWithRelations> = {}): TaskWithRelations {
  return {
    id: 'task-1',
    projectId: 'project-1',
    statusId: 'status-1',
    sprintId: null,
    title: 'Create login page',
    description: 'Implement login form',
    priority: TaskPriority.MEDIUM,
    position: 0,
    dueDate: null,
    createdById: 'user-1',
    createdAt,
    updatedAt,
    archivedAt: null,
    status: createStatus(),
    sprint: null,
    createdBy: { id: 'user-1', email: 'owner@example.com', firstName: null, lastName: null },
    assignees: [],
    ...overrides,
  };
}

function configureEditorAccess(repository: jest.Mocked<MockTasksRepository>): void {
  repository.findProjectById.mockResolvedValue(createProject());
  repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
}

describe('TasksService', () => {
  it('creates a task with the default status', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    configureEditorAccess(repository);
    repository.findDefaultStatus.mockResolvedValue(createStatus({ id: 'todo' }));
    repository.countActiveTasksInStatus.mockResolvedValue(3);
    repository.createTask.mockResolvedValue(createTask({ statusId: 'todo', status: createStatus({ id: 'todo' }), position: 3 }));

    const result = await service.createTask(createCurrentUser(), 'workspace-1', 'project-1', {
      title: 'Create login page',
      priority: TaskPriority.MEDIUM,
    });

    expect(repository.createTask).toHaveBeenCalledWith(expect.objectContaining({ statusId: 'todo', position: 3 }));
    expect(result.status.id).toBe('todo');
  });

  it('creates a task with a custom status', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    const status = createStatus({ id: 'progress', name: 'In Progress', isDefault: false });
    configureEditorAccess(repository);
    repository.findStatusById.mockResolvedValue(status);
    repository.countActiveTasksInStatus.mockResolvedValue(1);
    repository.createTask.mockResolvedValue(createTask({ statusId: 'progress', status, position: 1 }));

    await service.createTask(createCurrentUser(), 'workspace-1', 'project-1', {
      title: 'Create login page',
      statusId: 'progress',
      priority: TaskPriority.HIGH,
    });

    expect(repository.findDefaultStatus).not.toHaveBeenCalled();
    expect(repository.createTask).toHaveBeenCalledWith(expect.objectContaining({ statusId: 'progress', priority: TaskPriority.HIGH }));
  });

  it('rejects viewers creating tasks', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('VIEWER'));

    await expect(
      service.createTask(createCurrentUser(), 'workspace-1', 'project-1', { title: 'Create login page' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects task access for non-project members', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(null);

    await expect(service.listTasks(createCurrentUser(), 'workspace-1', 'project-1', {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects assigning a non-project member', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    configureEditorAccess(repository);
    repository.findTaskById.mockResolvedValue(createTask());
    repository.findProjectMember.mockResolvedValue(null);

    await expect(
      service.addAssignee(createCurrentUser(), 'workspace-1', 'project-1', 'task-1', { userId: 'outside-user' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects duplicate assignees', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    configureEditorAccess(repository);
    repository.findTaskById.mockResolvedValue(createTask());
    repository.findProjectMember.mockResolvedValue(createProjectMember());
    repository.createAssignee.mockRejectedValue(new Error('duplicate'));
    repository.isUniqueError.mockReturnValue(true);

    await expect(
      service.addAssignee(createCurrentUser(), 'workspace-1', 'project-1', 'task-1', { userId: 'assignee-1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('moves a task to another status and position', async () => {
    const repository = createRepositoryMock();
    const service = new TasksService(repository as unknown as TasksRepository);
    const done = createStatus({ id: 'done', name: 'Done', isDefault: false, isFinal: true });
    configureEditorAccess(repository);
    repository.findTaskById.mockResolvedValue(createTask());
    repository.findStatusById.mockResolvedValue(done);
    repository.moveTask.mockResolvedValue(createTask({ statusId: 'done', status: done, position: 2 }));

    const result = await service.moveTask(createCurrentUser(), 'workspace-1', 'project-1', 'task-1', {
      statusId: 'done',
      position: 2,
    });

    expect(repository.moveTask).toHaveBeenCalledWith('project-1', 'task-1', 'done', 2);
    expect(result.status.id).toBe('done');
    expect(result.position).toBe(2);
  });
});
