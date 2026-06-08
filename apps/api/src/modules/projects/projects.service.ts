import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Project, ProjectMember, ProjectRole, WorkspaceMember } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
// ProjectsRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ProjectsRepository } from './projects.repository';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { CreateProjectDto } from './dto/create-project.dto';
import type { CreateProjectMemberDto } from './dto/create-project-member.dto';
import type {
  ProjectDetailDto,
  ProjectListItemDto,
  ProjectMemberDto,
  ProjectResponseDto,
} from './dto/project-response.dto';
import type { UpdateProjectDto } from './dto/update-project.dto';
import type { UpdateProjectMemberDto } from './dto/update-project-member.dto';
import type { ProjectMemberWithProject, ProjectMemberWithUser, ProjectWithMembersCount } from './projects.repository';
import { RequireProjectEditor } from './guards/require-project-editor.guard';
import { RequireProjectMember } from './guards/require-project-member.guard';
import { RequireProjectOwner } from './guards/require-project-owner.guard';

@Injectable()
export class ProjectsService {
  constructor(private readonly projectsRepository: ProjectsRepository) {}

  async createProject(
    currentUser: CurrentUser,
    workspaceId: string,
    input: CreateProjectDto,
  ): Promise<ProjectResponseDto> {
    const workspaceMembership = await this.requireWorkspaceMember(currentUser.id, workspaceId);

    if (workspaceMembership.role === 'VIEWER') {
      throw new ForbiddenException('Workspace viewer cannot create projects');
    }

    const key = input.key.trim();
    const existingProject = await this.projectsRepository.findProjectByWorkspaceAndKey(workspaceId, key);

    if (existingProject) {
      throw new ConflictException('Project key already exists in workspace');
    }

    try {
      const result = await this.projectsRepository.createWithOwner({
        workspaceId,
        name: input.name.trim(),
        key,
        description: this.normalizeOptionalString(input.description),
        createdById: currentUser.id,
      });

      return this.toProjectResponse(result.project, result.member.role);
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'Project key already exists in workspace');
      throw error;
    }
  }

  async listProjects(currentUser: CurrentUser, workspaceId: string): Promise<ProjectListItemDto[]> {
    await this.requireWorkspaceMember(currentUser.id, workspaceId);
    const memberships = await this.projectsRepository.listForUser(workspaceId, currentUser.id);

    return memberships.map((membership) => this.toProjectListItem(membership));
  }

  async getProject(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
  ): Promise<ProjectDetailDto> {
    const membership = await this.requireProjectMemberInWorkspace(currentUser.id, workspaceId, projectId);

    return this.toProjectDetail(membership);
  }

  async updateProject(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    input: UpdateProjectDto,
  ): Promise<ProjectDetailDto> {
    const membership = RequireProjectEditor(
      await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId),
    );
    const data: {
      name?: string;
      description?: string | null;
      color?: string | null;
      icon?: string | null;
    } = {};

    if (input.name !== undefined) {
      data.name = input.name.trim();
    }

    if (input.description !== undefined) {
      data.description = this.normalizeOptionalString(input.description) ?? null;
    }

    if (input.color !== undefined) {
      data.color = this.normalizeOptionalString(input.color) ?? null;
    }

    if (input.icon !== undefined) {
      data.icon = this.normalizeOptionalString(input.icon) ?? null;
    }

    const project = await this.projectsRepository.updateProject(projectId, data);

    return this.toProjectDetailFromProject(project, membership.role);
  }

  async archiveProject(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
  ): Promise<{ success: true }> {
    RequireProjectOwner(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.projectsRepository.archiveProject(projectId);

    return { success: true };
  }

  async listMembers(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
  ): Promise<ProjectMemberDto[]> {
    await this.requireProjectMemberInWorkspace(currentUser.id, workspaceId, projectId);
    const members = await this.projectsRepository.listMembers(projectId);

    return members.map((member) => this.toMemberResponse(member));
  }

  async addMember(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    input: CreateProjectMemberDto,
  ): Promise<ProjectMemberDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const workspaceMembership = await this.projectsRepository.findWorkspaceMembership(workspaceId, input.userId);

    if (!workspaceMembership) {
      throw new ForbiddenException('User must be a workspace member before joining a project');
    }

    const existingMember = await this.projectsRepository.findMemberByProjectAndUser(projectId, input.userId);

    if (existingMember) {
      throw new ConflictException('User is already a project member');
    }

    try {
      const member = await this.projectsRepository.createMember({
        projectId,
        userId: input.userId,
        role: input.role,
      });

      return this.toMemberResponse(member);
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'User is already a project member');
      throw error;
    }
  }

  async updateMember(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    memberId: string,
    input: UpdateProjectMemberDto,
  ): Promise<ProjectMemberDto> {
    RequireProjectOwner(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const member = await this.requireProjectMemberById(projectId, memberId);

    if (member.role === 'OWNER' && input.role !== 'OWNER') {
      await this.assertNotLastOwner(member);
    }

    const updatedMember = await this.projectsRepository.updateMemberRole(memberId, input.role);
    const memberWithUser = await this.findMemberResponse(projectId, updatedMember.id);

    return this.toMemberResponse(memberWithUser);
  }

  async removeMember(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    memberId: string,
  ): Promise<{ success: true }> {
    RequireProjectOwner(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const member = await this.requireProjectMemberById(projectId, memberId);

    if (member.role === 'OWNER') {
      await this.assertNotLastOwner(member);
    }

    await this.projectsRepository.deleteMember(memberId);

    return { success: true };
  }

  private async requireWorkspaceMember(userId: string, workspaceId: string): Promise<WorkspaceMember> {
    const membership = await this.projectsRepository.findWorkspaceMembership(workspaceId, userId);

    if (!membership) {
      throw new ForbiddenException('Workspace membership required');
    }

    return membership;
  }

  private async requireProjectMemberInWorkspace(
    userId: string,
    workspaceId: string,
    projectId: string,
  ): Promise<ProjectMemberWithProject> {
    return RequireProjectMember(await this.getProjectMembershipInWorkspace(userId, workspaceId, projectId));
  }

  private async getProjectMembershipInWorkspace(
    userId: string,
    workspaceId: string,
    projectId: string,
  ): Promise<ProjectMemberWithProject | null> {
    const project = await this.projectsRepository.findProjectById(projectId);

    if (!project || project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    const membership = await this.projectsRepository.findProjectMembership(projectId, userId);

    if (!membership) {
      return null;
    }

    if (membership.project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    return membership;
  }

  private async requireProjectMemberById(projectId: string, memberId: string): Promise<ProjectMember> {
    const member = await this.projectsRepository.findMemberById(memberId);

    if (!member || member.projectId !== projectId) {
      throw new NotFoundException('Project member not found');
    }

    return member;
  }

  private async assertNotLastOwner(member: ProjectMember): Promise<void> {
    const ownersCount = await this.projectsRepository.countOwners(member.projectId);

    if (ownersCount <= 1) {
      throw new ForbiddenException('Last project owner cannot be removed or downgraded');
    }
  }

  private async findMemberResponse(projectId: string, memberId: string): Promise<ProjectMemberWithUser> {
    const members = await this.projectsRepository.listMembers(projectId);
    const member = members.find((candidate) => candidate.id === memberId);

    if (!member) {
      throw new NotFoundException('Project member not found');
    }

    return member;
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private toProjectResponse(project: Project, role: ProjectRole): ProjectResponseDto {
    return {
      id: project.id,
      name: project.name,
      key: project.key,
      description: project.description,
      role,
    };
  }

  private toProjectListItem(membership: ProjectMemberWithProject): ProjectListItemDto {
    return this.toProjectListItemFromProject(membership.project, membership.role);
  }

  private toProjectListItemFromProject(
    project: ProjectWithMembersCount,
    currentUserRole: ProjectRole,
  ): ProjectListItemDto {
    return {
      id: project.id,
      name: project.name,
      key: project.key,
      description: project.description,
      currentUserRole,
      membersCount: project._count.members,
      isArchived: project.isArchived,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  }

  private toProjectDetail(membership: ProjectMemberWithProject): ProjectDetailDto {
    return this.toProjectDetailFromProject(membership.project, membership.role);
  }

  private toProjectDetailFromProject(
    project: ProjectWithMembersCount,
    currentUserRole: ProjectRole,
  ): ProjectDetailDto {
    return {
      ...this.toProjectListItemFromProject(project, currentUserRole),
      color: project.color,
      icon: project.icon,
      workspaceId: project.workspaceId,
      createdById: project.createdById,
    };
  }

  private toMemberResponse(member: ProjectMemberWithUser): ProjectMemberDto {
    return {
      id: member.id,
      email: member.user.email,
      firstName: member.user.firstName,
      lastName: member.user.lastName,
      role: member.role,
    };
  }

  private throwConflictForUniqueError(error: unknown, message: string): void {
    if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(message);
    }
  }
}
