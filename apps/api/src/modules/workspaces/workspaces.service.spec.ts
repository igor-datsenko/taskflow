import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { UserRole, Workspace, WorkspaceInvitation, WorkspaceMember } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import { WorkspacesService } from './workspaces.service';
import type { WorkspacesRepository } from './workspaces.repository';
import type { WorkspaceMemberWithWorkspace } from './workspaces.repository';
import type { CurrentUser } from '../auth/types/current-user.type';

const createdAt = new Date('2026-06-06T11:00:00.000Z');
const updatedAt = new Date('2026-06-06T11:15:00.000Z');

type MockWorkspacesRepository = Pick<
  WorkspacesRepository,
  | 'acceptInvitation'
  | 'countActiveProjects'
  | 'countOwners'
  | 'createInvitation'
  | 'createWithOwner'
  | 'deleteMember'
  | 'deleteWorkspace'
  | 'findActiveInvitation'
  | 'findBySlug'
  | 'findInvitationByToken'
  | 'findMemberById'
  | 'findMemberByWorkspaceAndEmail'
  | 'findMembership'
  | 'findMembershipWithWorkspace'
  | 'findWorkspaceById'
  | 'listForUser'
  | 'listInvitations'
  | 'listMembers'
  | 'updateMemberRole'
  | 'updateWorkspace'
>;

function createRepositoryMock(): jest.Mocked<MockWorkspacesRepository> {
  return {
    acceptInvitation: jest.fn(),
    countActiveProjects: jest.fn(),
    countOwners: jest.fn(),
    createInvitation: jest.fn(),
    createWithOwner: jest.fn(),
    deleteMember: jest.fn(),
    deleteWorkspace: jest.fn(),
    findActiveInvitation: jest.fn(),
    findBySlug: jest.fn(),
    findInvitationByToken: jest.fn(),
    findMemberById: jest.fn(),
    findMemberByWorkspaceAndEmail: jest.fn(),
    findMembership: jest.fn(),
    findMembershipWithWorkspace: jest.fn(),
    findWorkspaceById: jest.fn(),
    listForUser: jest.fn(),
    listInvitations: jest.fn(),
    listMembers: jest.fn(),
    updateMemberRole: jest.fn(),
    updateWorkspace: jest.fn(),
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

function createWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'workspace-1',
    name: 'My Workspace',
    slug: 'my-workspace',
    description: 'Description',
    createdById: 'user-1',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createMember(overrides: Partial<WorkspaceMember> = {}): WorkspaceMember {
  return {
    id: 'member-1',
    workspaceId: 'workspace-1',
    userId: 'user-1',
    role: 'OWNER',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

function createMembershipWithWorkspace(
  overrides: Partial<WorkspaceMemberWithWorkspace> = {},
): WorkspaceMemberWithWorkspace {
  const workspace = {
    ...createWorkspace(),
    _count: {
      members: 1,
      projects: 2,
    },
  };

  return {
    ...createMember(),
    workspace,
    ...overrides,
  };
}

function createInvitation(overrides: Partial<WorkspaceInvitation> = {}): WorkspaceInvitation {
  const expiresAt = new Date('2099-06-13T11:00:00.000Z');

  return {
    id: 'invitation-1',
    workspaceId: 'workspace-1',
    email: 'invited@example.com',
    role: 'MEMBER',
    token: 'token-1',
    expiresAt,
    acceptedAt: null,
    invitedById: 'user-1',
    createdAt,
    updatedAt,
    ...overrides,
  };
}

describe('WorkspacesService', () => {
  it('creates a workspace and owner membership', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);
    const workspace = createWorkspace();
    const member = createMember({ role: 'OWNER' });

    repository.findBySlug.mockResolvedValue(null);
    repository.createWithOwner.mockResolvedValue({ workspace, member });

    const result = await service.createWorkspace(createCurrentUser(), {
      name: 'My Workspace',
      description: 'Description',
    });

    expect(repository.createWithOwner).toHaveBeenCalledWith({
      name: 'My Workspace',
      slug: 'my-workspace',
      description: 'Description',
      createdById: 'user-1',
    });
    expect(result.currentUserRole).toBe('OWNER');
    expect(result.membersCount).toBe(1);
    expect(result.projectsCount).toBe(0);
  });

  it('lists only workspaces for the current user', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);
    const membership = createMembershipWithWorkspace();

    repository.listForUser.mockResolvedValue([membership]);

    const result = await service.listMyWorkspaces(createCurrentUser({ id: 'user-1' }));

    expect(repository.listForUser).toHaveBeenCalledWith('user-1');
    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('workspace-1');
    expect(result[0]?.projectsCount).toBe(2);
  });

  it('rejects workspace access for non-members', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);

    repository.findWorkspaceById.mockResolvedValue(createWorkspace());
    repository.findMembershipWithWorkspace.mockResolvedValue(null);

    await expect(service.getWorkspace(createCurrentUser(), 'workspace-1')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects deleting a workspace with active projects', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);

    repository.findWorkspaceById.mockResolvedValue(createWorkspace());
    repository.findMembershipWithWorkspace.mockResolvedValue(
      createMembershipWithWorkspace({ role: 'OWNER' }),
    );
    repository.countActiveProjects.mockResolvedValue(1);

    await expect(
      service.deleteWorkspace(createCurrentUser(), 'workspace-1'),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(repository.deleteWorkspace).not.toHaveBeenCalled();
  });

  it('rejects admin removing an owner', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);

    repository.findWorkspaceById.mockResolvedValue(createWorkspace());
    repository.findMembershipWithWorkspace.mockResolvedValue(
      createMembershipWithWorkspace({ role: 'ADMIN' }),
    );
    repository.findMemberById.mockResolvedValue(createMember({ id: 'owner-member', role: 'OWNER' }));

    await expect(
      service.removeMember(createCurrentUser({ id: 'admin-user' }), 'workspace-1', 'owner-member'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects removing or downgrading the last owner', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);
    const ownerMembership = createMembershipWithWorkspace({ role: 'OWNER' });
    const ownerMember = createMember({ id: 'owner-member', role: 'OWNER' });

    repository.findWorkspaceById.mockResolvedValue(createWorkspace());
    repository.findMembershipWithWorkspace.mockResolvedValue(ownerMembership);
    repository.findMemberById.mockResolvedValue(ownerMember);
    repository.countOwners.mockResolvedValue(1);

    await expect(
      service.updateMember(createCurrentUser(), 'workspace-1', 'owner-member', { role: 'ADMIN' }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(
      service.removeMember(createCurrentUser(), 'workspace-1', 'owner-member'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('accepts invitations only for the matching current user email', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);
    const invitation = createInvitation();
    const acceptedInvitation = createInvitation({ acceptedAt: updatedAt });

    repository.findInvitationByToken.mockResolvedValueOnce(invitation);
    repository.findMembership.mockResolvedValue(null);
    repository.acceptInvitation.mockResolvedValue(acceptedInvitation);

    const result = await service.acceptInvitation(
      createCurrentUser({ id: 'invited-user', email: 'Invited@Example.com' }),
      { token: 'token-1' },
    );

    expect(repository.acceptInvitation).toHaveBeenCalledWith(
      expect.objectContaining({
        invitationId: 'invitation-1',
        workspaceId: 'workspace-1',
        userId: 'invited-user',
        role: 'MEMBER',
      }),
    );
    expect(result.acceptedAt).toBe(updatedAt);

    repository.findInvitationByToken.mockResolvedValueOnce(invitation);

    await expect(
      service.acceptInvitation(createCurrentUser({ email: 'other@example.com' }), { token: 'token-1' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects accepting an invitation when the user is already a member', async () => {
    const repository = createRepositoryMock();
    const service = new WorkspacesService(repository as unknown as WorkspacesRepository);

    repository.findInvitationByToken.mockResolvedValue(createInvitation());
    repository.findMembership.mockResolvedValue(createMember());

    await expect(
      service.acceptInvitation(createCurrentUser({ email: 'invited@example.com' }), { token: 'token-1' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
