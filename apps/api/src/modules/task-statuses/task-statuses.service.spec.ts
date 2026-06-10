import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { type Project, type ProjectMember, type TaskStatus, type UserRole } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { ProjectMemberWithProject } from '../projects/projects.repository';
import type { TaskStatusesRepository } from './task-statuses.repository';
import { TaskStatusesService } from './task-statuses.service';

const createdAt = new Date('2026-06-08T10:00:00.000Z');
const updatedAt = new Date('2026-06-08T10:15:00.000Z');

type MockTaskStatusesRepository = Pick<TaskStatusesRepository, 'countFinalStatuses' | 'createStatus' | 'deleteStatus' | 'findProjectById' | 'findProjectMembership' | 'findStatusById' | 'listStatuses' | 'reorderStatuses' | 'updateStatus'>;

function createRepositoryMock(): jest.Mocked<MockTaskStatusesRepository> {
  return {
    countFinalStatuses: jest.fn(),
    createStatus: jest.fn(),
    deleteStatus: jest.fn(),
    findProjectById: jest.fn(),
    findProjectMembership: jest.fn(),
    findStatusById: jest.fn(),
    listStatuses: jest.fn(),
    reorderStatuses: jest.fn(),
    updateStatus: jest.fn(),
  };
}

function createCurrentUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return { id: 'user-1', email: 'user@example.com', role: 'MEMBER' as UserRole, ...overrides };
}

function createProject(overrides: Partial<Project> = {}): Project {
  return { id: 'project-1', workspaceId: 'workspace-1', name: 'Project', key: 'PROJECT', description: null, color: null, icon: null, isArchived: false, createdById: 'user-1', createdAt, updatedAt, ...overrides };
}

function createMembership(role: ProjectMember['role']): ProjectMemberWithProject {
  return { id: 'member-1', projectId: 'project-1', userId: 'user-1', role, createdAt, updatedAt, project: { ...createProject(), _count: { members: 1 } } };
}

function createStatus(overrides: Partial<TaskStatus> = {}): TaskStatus {
  return { id: 'status-1', projectId: 'project-1', name: 'To Do', color: null, order: 0, isDefault: true, isFinal: false, createdAt, updatedAt, ...overrides };
}

describe('TaskStatusesService', () => {
  it('reorders statuses', async () => {
    const repository = createRepositoryMock();
    const service = new TaskStatusesService(repository as unknown as TaskStatusesRepository);
    const statuses = [
      createStatus({ id: 'todo', order: 0 }),
      createStatus({ id: 'progress', name: 'In Progress', order: 1, isDefault: false }),
      createStatus({ id: 'done', name: 'Done', order: 2, isDefault: false, isFinal: true }),
    ];

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.listStatuses.mockResolvedValue(statuses);
    repository.reorderStatuses.mockResolvedValue([statuses[2]!, statuses[0]!, statuses[1]!]);

    const result = await service.reorderStatuses(createCurrentUser(), 'workspace-1', 'project-1', { statusIds: ['done', 'todo', 'progress'] });

    expect(repository.reorderStatuses).toHaveBeenCalledWith('project-1', ['done', 'todo', 'progress']);
    expect(result.map((status) => status.id)).toEqual(['done', 'todo', 'progress']);
  });

  it('rejects invalid reorder lists', async () => {
    const repository = createRepositoryMock();
    const service = new TaskStatusesService(repository as unknown as TaskStatusesRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.listStatuses.mockResolvedValue([createStatus({ id: 'todo' }), createStatus({ id: 'done', isDefault: false, isFinal: true })]);

    await expect(service.reorderStatuses(createCurrentUser(), 'workspace-1', 'project-1', { statusIds: ['todo'] })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects viewers managing statuses', async () => {
    const repository = createRepositoryMock();
    const service = new TaskStatusesService(repository as unknown as TaskStatusesRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('VIEWER'));

    await expect(service.createStatus(createCurrentUser(), 'workspace-1', 'project-1', { name: 'Review', order: 2 })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
