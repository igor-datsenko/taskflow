import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Sprint } from '@prisma/client';
import { SprintStatus } from '@prisma/client';
import type { CurrentUser } from '../auth/types/current-user.type';
import { RequireProjectEditor } from '../projects/guards/require-project-editor.guard';
import { RequireProjectMember } from '../projects/guards/require-project-member.guard';
import type { CreateSprintDto } from './dto/create-sprint.dto';
import type { SprintResponseDto } from './dto/sprint-response.dto';
import type { UpdateSprintDto } from './dto/update-sprint.dto';
// SprintsRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { SprintsRepository } from './sprints.repository';

@Injectable()
export class SprintsService {
  constructor(private readonly sprintsRepository: SprintsRepository) {}

  async createSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, input: CreateSprintDto): Promise<SprintResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const sprint = await this.sprintsRepository.createSprint({
      projectId,
      name: input.name.trim(),
      goal: this.normalizeOptionalString(input.goal),
      startDate: this.toOptionalDate(input.startDate),
      endDate: this.toOptionalDate(input.endDate),
      createdById: currentUser.id,
    });

    return this.toSprintResponse(sprint);
  }

  async listSprints(currentUser: CurrentUser, workspaceId: string, projectId: string): Promise<SprintResponseDto[]> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const sprints = await this.sprintsRepository.listSprints(projectId);

    return sprints.map((sprint) => this.toSprintResponse(sprint));
  }

  async getSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, sprintId: string): Promise<SprintResponseDto> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const sprint = await this.requireSprintInProject(projectId, sprintId);

    return this.toSprintResponse(sprint);
  }

  async updateSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, sprintId: string, input: UpdateSprintDto): Promise<SprintResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireSprintInProject(projectId, sprintId);

    if (input.status === SprintStatus.ACTIVE) {
      await this.assertNoOtherActiveSprint(projectId, sprintId);
    }

    const data: Prisma.SprintUncheckedUpdateInput = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.goal !== undefined) data.goal = this.normalizeOptionalString(input.goal) ?? null;
    if (input.status !== undefined) data.status = input.status;
    if (input.startDate !== undefined) data.startDate = this.toOptionalDate(input.startDate);
    if (input.endDate !== undefined) data.endDate = this.toOptionalDate(input.endDate);

    const sprint = await this.sprintsRepository.updateSprint(sprintId, data);
    return this.toSprintResponse(sprint);
  }

  async cancelSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, sprintId: string): Promise<{ success: true }> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireSprintInProject(projectId, sprintId);
    await this.sprintsRepository.cancelSprint(sprintId);

    return { success: true };
  }

  async startSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, sprintId: string): Promise<SprintResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const sprint = await this.requireSprintInProject(projectId, sprintId);
    await this.assertNoOtherActiveSprint(projectId, sprintId);

    const updatedSprint = await this.sprintsRepository.updateSprint(sprint.id, {
      status: SprintStatus.ACTIVE,
      startDate: sprint.startDate ?? new Date(),
      completedAt: null,
    });

    return this.toSprintResponse(updatedSprint);
  }

  async completeSprint(currentUser: CurrentUser, workspaceId: string, projectId: string, sprintId: string): Promise<SprintResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const sprint = await this.requireSprintInProject(projectId, sprintId);
    const completedAt = new Date();
    const updatedSprint = await this.sprintsRepository.updateSprint(sprint.id, {
      status: SprintStatus.COMPLETED,
      completedAt,
      endDate: sprint.endDate ?? completedAt,
    });

    return this.toSprintResponse(updatedSprint);
  }

  private async getProjectMembershipInWorkspace(userId: string, workspaceId: string, projectId: string) {
    const project = await this.sprintsRepository.findProjectById(projectId);

    if (!project || project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    return this.sprintsRepository.findProjectMembership(projectId, userId);
  }

  private async requireSprintInProject(projectId: string, sprintId: string): Promise<Sprint> {
    const sprint = await this.sprintsRepository.findSprintById(sprintId);

    if (!sprint || sprint.projectId !== projectId) {
      throw new NotFoundException('Sprint not found');
    }

    return sprint;
  }

  private async assertNoOtherActiveSprint(projectId: string, sprintId: string): Promise<void> {
    const activeSprint = await this.sprintsRepository.findActiveSprint(projectId);

    if (activeSprint && activeSprint.id !== sprintId) {
      throw new ConflictException('Project already has an active sprint');
    }
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private toOptionalDate(value: string | undefined): Date | undefined {
    return value ? new Date(value) : undefined;
  }

  private toSprintResponse(sprint: Sprint): SprintResponseDto {
    return {
      id: sprint.id,
      projectId: sprint.projectId,
      name: sprint.name,
      goal: sprint.goal,
      status: sprint.status,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      completedAt: sprint.completedAt,
      createdById: sprint.createdById,
      createdAt: sprint.createdAt,
      updatedAt: sprint.updatedAt,
    };
  }
}
