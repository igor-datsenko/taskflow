import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Workspace, WorkspaceInvitation, WorkspaceMember, WorkspaceRole } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { randomBytes } from 'node:crypto';
// WorkspacesRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { WorkspacesRepository } from './workspaces.repository';
import type {
  WorkspaceDetailDto,
  WorkspaceInvitationDto,
  WorkspaceListItemDto,
  WorkspaceMemberDto,
  WorkspaceResponseDto,
} from './dto/workspace-response.dto';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { CreateWorkspaceDto } from './dto/create-workspace.dto';
import type { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import type { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';
import type { CreateWorkspaceInvitationDto } from './dto/create-workspace-invitation.dto';
import type { AcceptWorkspaceInvitationDto } from './dto/accept-workspace-invitation.dto';
import type { WorkspaceMemberWithUser, WorkspaceMemberWithWorkspace } from './workspaces.repository';
import { isWorkspaceAdminRole, isWorkspaceOwnerRole } from './guards/workspace-permissions.helper';

const INVITATION_TTL_DAYS = 7;

@Injectable()
export class WorkspacesService {
  constructor(private readonly workspacesRepository: WorkspacesRepository) {}

  async createWorkspace(
    currentUser: CurrentUser,
    input: CreateWorkspaceDto,
  ): Promise<WorkspaceDetailDto> {
    const name = input.name.trim();
    const slug = await this.generateUniqueSlug(name);

    try {
      const result = await this.workspacesRepository.createWithOwner({
        name,
        slug,
        description: this.normalizeOptionalString(input.description),
        createdById: currentUser.id,
      });

      return {
        ...this.toWorkspaceBase(result.workspace, result.member.role),
        membersCount: 1,
        projectsCount: 0,
      };
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'Workspace already exists');
      throw error;
    }
  }

  async listMyWorkspaces(currentUser: CurrentUser): Promise<WorkspaceListItemDto[]> {
    const memberships = await this.workspacesRepository.listForUser(currentUser.id);

    return memberships.map((membership) => this.toWorkspaceListItem(membership));
  }

  async getWorkspace(
    currentUser: CurrentUser,
    workspaceId: string,
  ): Promise<WorkspaceDetailDto> {
    const membership = await this.requireMember(currentUser.id, workspaceId);

    return this.toWorkspaceDetail(membership);
  }

  async updateWorkspace(
    currentUser: CurrentUser,
    workspaceId: string,
    input: UpdateWorkspaceDto,
  ): Promise<WorkspaceDetailDto> {
    const membership = await this.requireAdmin(currentUser.id, workspaceId);
    const data: { name?: string; slug?: string; description?: string | null } = {};

    if (input.name !== undefined) {
      const name = input.name.trim();
      data.name = name;

      if (name !== membership.workspace.name) {
        data.slug = await this.generateUniqueSlug(name, workspaceId);
      }
    }

    if (input.description !== undefined) {
      data.description = this.normalizeOptionalString(input.description) ?? null;
    }

    try {
      const workspace = await this.workspacesRepository.updateWorkspace(workspaceId, data);

      return {
        ...this.toWorkspaceBase(workspace, membership.role),
        membersCount: workspace._count.members,
        projectsCount: workspace._count.projects,
      };
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'Workspace slug already exists');
      throw error;
    }
  }

  async deleteWorkspace(currentUser: CurrentUser, workspaceId: string): Promise<{ success: true }> {
    await this.requireOwner(currentUser.id, workspaceId);
    const activeProjectsCount = await this.workspacesRepository.countActiveProjects(workspaceId);

    if (activeProjectsCount > 0) {
      throw new ConflictException('Workspace cannot be deleted while it has active projects');
    }

    await this.workspacesRepository.deleteWorkspace(workspaceId);

    return { success: true };
  }

  async listMembers(currentUser: CurrentUser, workspaceId: string): Promise<WorkspaceMemberDto[]> {
    await this.requireMember(currentUser.id, workspaceId);
    const members = await this.workspacesRepository.listMembers(workspaceId);

    return members.map((member) => this.toMemberResponse(member));
  }

  async updateMember(
    currentUser: CurrentUser,
    workspaceId: string,
    memberId: string,
    input: UpdateWorkspaceMemberDto,
  ): Promise<WorkspaceMemberDto> {
    await this.requireAdmin(currentUser.id, workspaceId);
    const member = await this.requireMemberById(workspaceId, memberId);

    if (member.role === 'OWNER' && input.role !== 'OWNER') {
      await this.assertNotLastOwner(member);
    }

    const updatedMember = await this.workspacesRepository.updateMemberRole(memberId, input.role);
    const [memberWithUser] = await this.workspacesRepository.listMembers(workspaceId).then((members) =>
      members.filter((candidate) => candidate.id === updatedMember.id),
    );

    if (!memberWithUser) {
      throw new NotFoundException('Workspace member not found');
    }

    return this.toMemberResponse(memberWithUser);
  }

  async removeMember(
    currentUser: CurrentUser,
    workspaceId: string,
    memberId: string,
  ): Promise<{ success: true }> {
    const actorMembership = await this.requireAdmin(currentUser.id, workspaceId);
    const member = await this.requireMemberById(workspaceId, memberId);

    if (actorMembership.role === 'ADMIN' && member.role === 'OWNER') {
      throw new ForbiddenException('Admin cannot remove an owner');
    }

    if (member.role === 'OWNER') {
      await this.assertNotLastOwner(member);
    }

    await this.workspacesRepository.deleteMember(memberId);

    return { success: true };
  }

  async createInvitation(
    currentUser: CurrentUser,
    workspaceId: string,
    input: CreateWorkspaceInvitationDto,
  ): Promise<WorkspaceInvitationDto> {
    await this.requireAdmin(currentUser.id, workspaceId);
    const email = this.normalizeEmail(input.email);
    const existingMember = await this.workspacesRepository.findMemberByWorkspaceAndEmail(
      workspaceId,
      email,
    );

    if (existingMember) {
      throw new ConflictException('User is already a workspace member');
    }

    const activeInvitation = await this.workspacesRepository.findActiveInvitation(
      workspaceId,
      email,
      new Date(),
    );

    if (activeInvitation) {
      throw new ConflictException('Active invitation already exists');
    }

    const invitation = await this.workspacesRepository.createInvitation({
      workspaceId,
      email,
      role: input.role,
      token: await this.generateUniqueInvitationToken(),
      expiresAt: this.getInvitationExpiry(),
      invitedById: currentUser.id,
    });

    return this.toInvitationResponse(invitation);
  }

  async listInvitations(
    currentUser: CurrentUser,
    workspaceId: string,
  ): Promise<WorkspaceInvitationDto[]> {
    await this.requireAdmin(currentUser.id, workspaceId);
    const invitations = await this.workspacesRepository.listInvitations(workspaceId);

    return invitations.map((invitation) => this.toInvitationResponse(invitation));
  }

  async acceptInvitation(
    currentUser: CurrentUser,
    input: AcceptWorkspaceInvitationDto,
  ): Promise<WorkspaceInvitationDto> {
    const invitation = await this.workspacesRepository.findInvitationByToken(input.token);

    if (!invitation || invitation.acceptedAt) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('Invitation has expired');
    }

    if (this.normalizeEmail(currentUser.email) !== invitation.email) {
      throw new ForbiddenException('Invitation email does not match current user');
    }

    const existingMember = await this.workspacesRepository.findMembership(
      invitation.workspaceId,
      currentUser.id,
    );

    if (existingMember) {
      throw new ConflictException('User is already a workspace member');
    }

    try {
      const acceptedInvitation = await this.workspacesRepository.acceptInvitation({
        invitationId: invitation.id,
        workspaceId: invitation.workspaceId,
        userId: currentUser.id,
        role: invitation.role,
        acceptedAt: new Date(),
      });

      return this.toInvitationResponse(acceptedInvitation);
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'User is already a workspace member');
      throw error;
    }
  }

  private async requireMember(userId: string, workspaceId: string): Promise<WorkspaceMemberWithWorkspace> {
    const workspace = await this.workspacesRepository.findWorkspaceById(workspaceId);

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    const membership = await this.workspacesRepository.findMembershipWithWorkspace(workspaceId, userId);

    if (!membership) {
      throw new ForbiddenException('Workspace membership required');
    }

    return membership;
  }

  private async requireAdmin(userId: string, workspaceId: string): Promise<WorkspaceMemberWithWorkspace> {
    const membership = await this.requireMember(userId, workspaceId);

    if (!isWorkspaceAdminRole(membership.role)) {
      throw new ForbiddenException('Workspace admin role required');
    }

    return membership;
  }

  private async requireOwner(userId: string, workspaceId: string): Promise<WorkspaceMemberWithWorkspace> {
    const membership = await this.requireMember(userId, workspaceId);

    if (!isWorkspaceOwnerRole(membership.role)) {
      throw new ForbiddenException('Workspace owner role required');
    }

    return membership;
  }

  private async requireMemberById(workspaceId: string, memberId: string): Promise<WorkspaceMember> {
    const member = await this.workspacesRepository.findMemberById(memberId);

    if (!member || member.workspaceId !== workspaceId) {
      throw new NotFoundException('Workspace member not found');
    }

    return member;
  }

  private async assertNotLastOwner(member: WorkspaceMember): Promise<void> {
    const ownersCount = await this.workspacesRepository.countOwners(member.workspaceId);

    if (ownersCount <= 1) {
      throw new ForbiddenException('Last workspace owner cannot be removed or downgraded');
    }
  }

  private async generateUniqueSlug(name: string, excludeWorkspaceId?: string): Promise<string> {
    const baseSlug = this.slugify(name);
    let candidate = baseSlug;
    let suffix = 2;
    let existingWorkspace = await this.workspacesRepository.findBySlug(candidate);

    while (existingWorkspace && existingWorkspace.id !== excludeWorkspaceId) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
      existingWorkspace = await this.workspacesRepository.findBySlug(candidate);
    }

    return candidate;
  }

  private slugify(value: string): string {
    const slug = value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return slug || 'workspace';
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private getInvitationExpiry(): Date {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + INVITATION_TTL_DAYS);

    return expiresAt;
  }

  private async generateUniqueInvitationToken(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const token = randomBytes(32).toString('hex');
      const existingInvitation = await this.workspacesRepository.findInvitationByToken(token);

      if (!existingInvitation) {
        return token;
      }
    }

    throw new ConflictException('Could not generate unique invitation token');
  }

  private toWorkspaceBase(
    workspace: Workspace,
    currentUserRole: WorkspaceRole,
  ): WorkspaceResponseDto {
    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      description: workspace.description,
      currentUserRole,
      createdAt: workspace.createdAt,
      updatedAt: workspace.updatedAt,
    };
  }

  private toWorkspaceListItem(membership: WorkspaceMemberWithWorkspace): WorkspaceListItemDto {
    return this.toWorkspaceDetail(membership);
  }

  private toWorkspaceDetail(membership: WorkspaceMemberWithWorkspace): WorkspaceDetailDto {
    return {
      ...this.toWorkspaceBase(membership.workspace, membership.role),
      membersCount: membership.workspace._count.members,
      projectsCount: membership.workspace._count.projects,
    };
  }

  private toMemberResponse(member: WorkspaceMemberWithUser): WorkspaceMemberDto {
    return {
      id: member.id,
      workspaceId: member.workspaceId,
      userId: member.userId,
      email: member.user.email,
      firstName: member.user.firstName,
      lastName: member.user.lastName,
      role: member.role,
      createdAt: member.createdAt,
      updatedAt: member.updatedAt,
    };
  }

  private toInvitationResponse(invitation: WorkspaceInvitation): WorkspaceInvitationDto {
    return {
      id: invitation.id,
      workspaceId: invitation.workspaceId,
      email: invitation.email,
      role: invitation.role,
      token: invitation.token,
      expiresAt: invitation.expiresAt,
      acceptedAt: invitation.acceptedAt,
      invitedById: invitation.invitedById,
      createdAt: invitation.createdAt,
      updatedAt: invitation.updatedAt,
    };
  }

  private throwConflictForUniqueError(error: unknown, message: string): void {
    if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(message);
    }
  }
}
