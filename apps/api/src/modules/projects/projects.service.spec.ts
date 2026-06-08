import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { Project, ProjectMember, UserRole, WorkspaceMember } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import type { CurrentUser } from '../auth/types/current-user.type';
import { ProjectsService } from './projects.service';
import type { ProjectsRepository, ProjectMemberWithProject } from './projects.repository';

const createdAt = new Date('2026-06-07T11:00:00.000Z');
const updatedAt = new Date('2026-06-07T11:15:00.000Z');

type MockProjectsRepository = Pick<
  ProjectsRepository,
  | 'archiveProject'
  | 'countOwners'
  | 'createMember'
  | 'createWithOwner'
  | 'deleteMember'
  | 'findMemberById'
  | 'findMemberByProjectAndUser'
  | 'findProjectById'
  | 'findProjectByWorkspaceAndKey'
  | 'findProjectMembership'
  | 'findWorkspaceMembership'
  | 'listForUser'
  | 'listMembers'
  | 'updateMemberRole'
  | 'updateProject'
>;

function createRepositoryMock(): jest.Mocked<MockProjectsRepository> {
  return {
    archiveProject: jest.fn(),
    countOwners: jest.fn(),
    createMember: jest.fn(),
    createWithOwner: jest.fn(),
    deleteMember: jest.fn(),
    findMemberById: jest.fn(),
    findMemberByProjectAndUser: jest.fn(),
    findProjectById: jest.fn(),
    findProjectByWorkspaceAndKey: jest.fn(),
    findProjectMembership: jest.fn(),
    findWorkspaceMembership: jest.fn(),
    listForUser: jest.fn(),
    listMembers: jest.fn(),
    updateMemberRole: jest.fn(),
    updateProject: jest.fn(),
  };
}

function createCurrentUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 'user-1',
    email: 'owner@example.com',
    role: 'MEMBER' as UserRole,
    ...overrides,
  };
}

function createWorkspaceMember(overrides: Partial<WorkspaceMember> = {}): WorkspaceMember {
  return {
    id: 'workspace-member-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    role: 'OWNER',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    workspaceId: 'workspace-1',
    name: 'TaskFlow Platform',
    key: 'TASKFLOW',
    description: 'Main platform development',
    color: null,
    icon: null,
    isArchived: false,
    createdById: 'user-1',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createProjectMember(overrides: Partial<ProjectMember> = {}): ProjectMember {
  return {
    id: 'project-member-1',
    projectId: 'project-1',
    userId: 'user-1',
    role: 'OWNER',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createProjectMembership(
  overrides: Partial<ProjectMemberWithProject> = {},
): ProjectMemberWithProject {
  const project = {
    ...createProject(),
    _count: {
      members: 1,
    },
  };

  return {
    ...createProjectMember(),
    project,
    ...overrides,
  };
}

describe('ProjectsService', () => {
  it('creates a project and adds the creator as owner', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);
    const project = createProject();
    const member = createProjectMember({ role: 'OWNER' });

    repository.findWorkspaceMembership.mockResolvedValue(createWorkspaceMember({ role: 'MEMBER' }));
    repository.findProjectByWorkspaceAndKey.mockResolvedValue(null);
    repository.createWithOwner.mockResolvedValue({ project, member });

    const result = await service.createProject(createCurrentUser(), 'workspace-1', {
      name: 'TaskFlow Platform',
      key: 'TASKFLOW',
      description: 'Main platform development',
    });

    expect(repository.createWithOwner).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      name: 'TaskFlow Platform',
      key: 'TASKFLOW',
      description: 'Main platform development',
      createdById: 'user-1',
    });
    expect(result.role).toBe('OWNER');
  });

  it('rejects workspace viewers creating projects', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);

    repository.findWorkspaceMembership.mockResolvedValue(createWorkspaceMember({ role: 'VIEWER' }));

    await expect(
      service.createProject(createCurrentUser(), 'workspace-1', {
        name: 'TaskFlow Platform',
        key: 'TASKFLOW',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects project access for non-members', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(null);

    await expect(
      service.getProject(createCurrentUser({ id: 'non-member' }), 'workspace-1', 'project-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects duplicate project keys inside a workspace', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);

    repository.findWorkspaceMembership.mockResolvedValue(createWorkspaceMember({ role: 'ADMIN' }));
    repository.findProjectByWorkspaceAndKey.mockResolvedValue(createProject());

    await expect(
      service.createProject(createCurrentUser(), 'workspace-1', {
        name: 'TaskFlow Platform',
        key: 'TASKFLOW',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects removing the last project owner', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createProjectMembership({ role: 'OWNER' }));
    repository.findMemberById.mockResolvedValue(createProjectMember({ role: 'OWNER' }));
    repository.countOwners.mockResolvedValue(1);

    await expect(
      service.removeMember(createCurrentUser(), 'workspace-1', 'project-1', 'project-member-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects adding a workspace non-member to a project', async () => {
    const repository = createRepositoryMock();
    const service = new ProjectsService(repository as unknown as ProjectsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createProjectMembership({ role: 'OWNER' }));
    repository.findWorkspaceMembership.mockResolvedValue(null);

    await expect(
      service.addMember(createCurrentUser(), 'workspace-1', 'project-1', {
        userId: 'outside-user',
        role: 'EDITOR',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
