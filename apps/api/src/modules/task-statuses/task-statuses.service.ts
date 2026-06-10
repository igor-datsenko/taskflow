import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, TaskStatus } from '@prisma/client';
import type { CurrentUser } from '../auth/types/current-user.type';
import { RequireProjectEditor } from '../projects/guards/require-project-editor.guard';
import { RequireProjectMember } from '../projects/guards/require-project-member.guard';
import type { CreateTaskStatusDto } from './dto/create-task-status.dto';
import type { ReorderTaskStatusesDto } from './dto/reorder-task-statuses.dto';
import type { TaskStatusResponseDto } from './dto/task-status-response.dto';
import type { UpdateTaskStatusDto } from './dto/update-task-status.dto';
// TaskStatusesRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { TaskStatusesRepository } from './task-statuses.repository';

@Injectable()
export class TaskStatusesService {
  constructor(private readonly taskStatusesRepository: TaskStatusesRepository) {}

  async createStatus(currentUser: CurrentUser, workspaceId: string, projectId: string, input: CreateTaskStatusDto): Promise<TaskStatusResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const status = await this.taskStatusesRepository.createStatus({
      projectId,
      name: input.name.trim(),
      color: this.normalizeOptionalString(input.color),
      order: input.order,
      isDefault: input.isDefault ?? false,
      isFinal: input.isFinal ?? false,
    });

    return this.toStatusResponse(status);
  }

  async listStatuses(currentUser: CurrentUser, workspaceId: string, projectId: string): Promise<TaskStatusResponseDto[]> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const statuses = await this.taskStatusesRepository.listStatuses(projectId);

    return statuses.map((status) => this.toStatusResponse(status));
  }

  async updateStatus(currentUser: CurrentUser, workspaceId: string, projectId: string, statusId: string, input: UpdateTaskStatusDto): Promise<TaskStatusResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const status = await this.requireStatusInProject(projectId, statusId);

    if (status.isFinal && input.isFinal === false) {
      await this.assertNotOnlyFinalStatus(status);
    }

    const data: Prisma.TaskStatusUncheckedUpdateInput = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.color !== undefined) data.color = this.normalizeOptionalString(input.color) ?? null;
    if (input.order !== undefined) data.order = input.order;
    if (input.isDefault !== undefined) data.isDefault = input.isDefault;
    if (input.isFinal !== undefined) data.isFinal = input.isFinal;

    const updatedStatus = await this.taskStatusesRepository.updateStatus(statusId, projectId, data);
    return this.toStatusResponse(updatedStatus);
  }

  async deleteStatus(currentUser: CurrentUser, workspaceId: string, projectId: string, statusId: string): Promise<{ success: true }> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const status = await this.requireStatusInProject(projectId, statusId);

    if (status.isDefault) {
      throw new ConflictException('Default status cannot be deleted');
    }

    if (status.isFinal) {
      await this.assertNotOnlyFinalStatus(status);
    }

    await this.taskStatusesRepository.deleteStatus(statusId);
    return { success: true };
  }

  async reorderStatuses(currentUser: CurrentUser, workspaceId: string, projectId: string, input: ReorderTaskStatusesDto): Promise<TaskStatusResponseDto[]> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const statuses = await this.taskStatusesRepository.listStatuses(projectId);
    const knownStatusIds = new Set(statuses.map((status) => status.id));
    const requestedStatusIds = new Set(input.statusIds);

    if (requestedStatusIds.size !== input.statusIds.length) {
      throw new BadRequestException('Status IDs must be unique');
    }

    if (statuses.length !== input.statusIds.length || input.statusIds.some((statusId) => !knownStatusIds.has(statusId))) {
      throw new BadRequestException('Reorder list must include every project status exactly once');
    }

    const reorderedStatuses = await this.taskStatusesRepository.reorderStatuses(projectId, input.statusIds);
    return reorderedStatuses.map((status) => this.toStatusResponse(status));
  }

  private async getProjectMembershipInWorkspace(userId: string, workspaceId: string, projectId: string) {
    const project = await this.taskStatusesRepository.findProjectById(projectId);

    if (!project || project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    return this.taskStatusesRepository.findProjectMembership(projectId, userId);
  }

  private async requireStatusInProject(projectId: string, statusId: string): Promise<TaskStatus> {
    const status = await this.taskStatusesRepository.findStatusById(statusId);

    if (!status || status.projectId !== projectId) {
      throw new NotFoundException('Task status not found');
    }

    return status;
  }

  private async assertNotOnlyFinalStatus(status: TaskStatus): Promise<void> {
    const finalStatusesCount = await this.taskStatusesRepository.countFinalStatuses(status.projectId);

    if (finalStatusesCount <= 1) {
      throw new ConflictException('Last final status cannot be deleted or unset');
    }
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private toStatusResponse(status: TaskStatus): TaskStatusResponseDto {
    return {
      id: status.id,
      projectId: status.projectId,
      name: status.name,
      color: status.color,
      order: status.order,
      isDefault: status.isDefault,
      isFinal: status.isFinal,
      createdAt: status.createdAt,
      updatedAt: status.updatedAt,
    };
  }
}
