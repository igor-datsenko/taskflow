import { ConflictException, ForbiddenException } from '@nestjs/common';
import { SprintStatus, type Project, type ProjectMember, type Sprint, type UserRole } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { ProjectMemberWithProject } from '../projects/projects.repository';
import type { SprintsRepository } from './sprints.repository';
import { SprintsService } from './sprints.service';

const createdAt = new Date('2026-06-08T10:00:00.000Z');
const updatedAt = new Date('2026-06-08T10:15:00.000Z');

type MockSprintsRepository = Pick<SprintsRepository, 'cancelSprint' | 'createSprint' | 'findActiveSprint' | 'findProjectById' | 'findProjectMembership' | 'findSprintById' | 'listSprints' | 'updateSprint'>;

function createRepositoryMock(): jest.Mocked<MockSprintsRepository> {
  return {
    cancelSprint: jest.fn(),
    createSprint: jest.fn(),
    findActiveSprint: jest.fn(),
    findProjectById: jest.fn(),
    findProjectMembership: jest.fn(),
    findSprintById: jest.fn(),
    listSprints: jest.fn(),
    updateSprint: jest.fn(),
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

function createSprint(overrides: Partial<Sprint> = {}): Sprint {
  return { id: 'sprint-1', projectId: 'project-1', name: 'Sprint 1', goal: null, status: SprintStatus.PLANNED, startDate: null, endDate: null, completedAt: null, createdById: 'user-1', createdAt, updatedAt, ...overrides };
}

describe('SprintsService', () => {
  it('allows only one active sprint per project', async () => {
    const repository = createRepositoryMock();
    const service = new SprintsService(repository as unknown as SprintsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.findSprintById.mockResolvedValue(createSprint({ id: 'sprint-2' }));
    repository.findActiveSprint.mockResolvedValue(createSprint({ id: 'sprint-1', status: SprintStatus.ACTIVE }));

    await expect(service.startSprint(createCurrentUser(), 'workspace-1', 'project-1', 'sprint-2')).rejects.toBeInstanceOf(ConflictException);
  });

  it('completes a sprint', async () => {
    const repository = createRepositoryMock();
    const service = new SprintsService(repository as unknown as SprintsRepository);
    const sprint = createSprint({ status: SprintStatus.ACTIVE });

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.findSprintById.mockResolvedValue(sprint);
    repository.updateSprint.mockResolvedValue({ ...sprint, status: SprintStatus.COMPLETED, completedAt: updatedAt, endDate: updatedAt });

    const result = await service.completeSprint(createCurrentUser(), 'workspace-1', 'project-1', 'sprint-1');

    expect(repository.updateSprint).toHaveBeenCalledWith('sprint-1', expect.objectContaining({ status: SprintStatus.COMPLETED }));
    expect(result.status).toBe(SprintStatus.COMPLETED);
    expect(result.completedAt).toBe(updatedAt);
  });

  it('rejects viewers managing sprints', async () => {
    const repository = createRepositoryMock();
    const service = new SprintsService(repository as unknown as SprintsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('VIEWER'));

    await expect(service.createSprint(createCurrentUser(), 'workspace-1', 'project-1', { name: 'Sprint 1' })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
