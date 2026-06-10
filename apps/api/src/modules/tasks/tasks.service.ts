import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, Sprint, TaskStatus } from '@prisma/client';
import { TaskPriority } from '@prisma/client';
import type { CurrentUser } from '../auth/types/current-user.type';
import { RequireProjectEditor } from '../projects/guards/require-project-editor.guard';
import { RequireProjectMember } from '../projects/guards/require-project-member.guard';
import type { AssignTaskDto } from './dto/assign-task.dto';
import type { CreateTaskDto } from './dto/create-task.dto';
import type { ListTasksQueryDto } from './dto/list-tasks-query.dto';
import type { MoveTaskDto } from './dto/move-task.dto';
import type { TaskResponseDto } from './dto/task-response.dto';
import type { UpdateTaskDto } from './dto/update-task.dto';
// TasksRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { TasksRepository } from './tasks.repository';
import type { TaskWithRelations } from './tasks.repository';

@Injectable()
export class TasksService {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async createTask(currentUser: CurrentUser, workspaceId: string, projectId: string, input: CreateTaskDto): Promise<TaskResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const status = input.statusId
      ? await this.requireStatusInProject(projectId, input.statusId)
      : await this.requireDefaultStatus(projectId);
    const sprint = input.sprintId ? await this.requireSprintInProject(projectId, input.sprintId) : null;
    const position = await this.tasksRepository.countActiveTasksInStatus(projectId, status.id);
    const task = await this.tasksRepository.createTask({
      projectId,
      statusId: status.id,
      sprintId: sprint?.id,
      title: input.title.trim(),
      description: this.normalizeOptionalString(input.description),
      priority: input.priority ?? TaskPriority.MEDIUM,
      position,
      dueDate: this.toOptionalDate(input.dueDate),
      createdById: currentUser.id,
    });

    return this.toTaskResponse(task);
  }

  async listTasks(currentUser: CurrentUser, workspaceId: string, projectId: string, filters: ListTasksQueryDto): Promise<TaskResponseDto[]> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.assertFiltersBelongToProject(projectId, filters);
    const tasks = await this.tasksRepository.listTasks(projectId, filters);

    return tasks.map((task) => this.toTaskResponse(task));
  }

  async getTask(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string): Promise<TaskResponseDto> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const task = await this.requireTaskInProject(projectId, taskId);

    return this.toTaskResponse(task);
  }

  async updateTask(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string, input: UpdateTaskDto): Promise<TaskResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const existingTask = await this.requireTaskInProject(projectId, taskId);
    const data: Prisma.TaskUncheckedUpdateInput = {};

    if (input.title !== undefined) data.title = input.title.trim();
    if (input.description !== undefined) data.description = this.normalizeOptionalString(input.description) ?? null;
    if (input.priority !== undefined) data.priority = input.priority;
    if (input.dueDate !== undefined) data.dueDate = this.toOptionalDate(input.dueDate) ?? null;

    if (input.statusId !== undefined) {
      const status = await this.requireStatusInProject(projectId, input.statusId);
      data.statusId = status.id;
      if (status.id !== existingTask.status.id) {
        data.position = await this.tasksRepository.countActiveTasksInStatus(projectId, status.id);
      }
    }

    if (input.sprintId !== undefined) {
      const sprint = input.sprintId ? await this.requireSprintInProject(projectId, input.sprintId) : null;
      data.sprintId = sprint?.id ?? null;
    }

    const task = await this.tasksRepository.updateTask(taskId, data);
    return this.toTaskResponse(task);
  }

  async archiveTask(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string): Promise<{ success: true }> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireTaskInProject(projectId, taskId);
    await this.tasksRepository.archiveTask(taskId, new Date());

    return { success: true };
  }

  async moveTask(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string, input: MoveTaskDto): Promise<TaskResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireTaskInProject(projectId, taskId);
    const status = await this.requireStatusInProject(projectId, input.statusId);
    const task = await this.tasksRepository.moveTask(projectId, taskId, status.id, input.position);

    return this.toTaskResponse(task);
  }

  async addAssignee(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string, input: AssignTaskDto): Promise<TaskResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireTaskInProject(projectId, taskId);
    const assigneeMembership = await this.tasksRepository.findProjectMember(projectId, input.userId);

    if (!assigneeMembership) {
      throw new ForbiddenException('Assigned user must be a project member');
    }

    try {
      await this.tasksRepository.createAssignee(taskId, input.userId);
    } catch (error: unknown) {
      if (this.tasksRepository.isUniqueError(error)) {
        throw new ConflictException('User is already assigned to task');
      }
      throw error;
    }

    const task = await this.requireTaskInProject(projectId, taskId);
    return this.toTaskResponse(task);
  }

  async removeAssignee(currentUser: CurrentUser, workspaceId: string, projectId: string, taskId: string, userId: string): Promise<{ success: true }> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireTaskInProject(projectId, taskId);
    await this.tasksRepository.deleteAssignee(taskId, userId);

    return { success: true };
  }

  private async getProjectMembershipInWorkspace(userId: string, workspaceId: string, projectId: string) {
    const project = await this.tasksRepository.findProjectById(projectId);

    if (!project || project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    return this.tasksRepository.findProjectMembership(projectId, userId);
  }

  private async requireTaskInProject(projectId: string, taskId: string): Promise<TaskWithRelations> {
    const task = await this.tasksRepository.findTaskById(taskId);

    if (!task || task.projectId !== projectId) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  private async requireStatusInProject(projectId: string, statusId: string): Promise<TaskStatus> {
    const status = await this.tasksRepository.findStatusById(statusId);

    if (!status || status.projectId !== projectId) {
      throw new NotFoundException('Task status not found');
    }

    return status;
  }

  private async requireDefaultStatus(projectId: string): Promise<TaskStatus> {
    const status = await this.tasksRepository.findDefaultStatus(projectId);

    if (!status) {
      throw new ConflictException('Default task status not found');
    }

    return status;
  }

  private async requireSprintInProject(projectId: string, sprintId: string): Promise<Sprint> {
    const sprint = await this.tasksRepository.findSprintById(sprintId);

    if (!sprint || sprint.projectId !== projectId) {
      throw new NotFoundException('Sprint not found');
    }

    return sprint;
  }

  private async assertFiltersBelongToProject(projectId: string, filters: ListTasksQueryDto): Promise<void> {
    if (filters.statusId) await this.requireStatusInProject(projectId, filters.statusId);
    if (filters.sprintId) await this.requireSprintInProject(projectId, filters.sprintId);
    if (filters.assigneeId) {
      const membership = await this.tasksRepository.findProjectMember(projectId, filters.assigneeId);
      if (!membership) throw new NotFoundException('Assignee not found in project');
    }
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private toOptionalDate(value: string | undefined): Date | undefined {
    return value ? new Date(value) : undefined;
  }

  private toTaskResponse(task: TaskWithRelations): TaskResponseDto {
    return {
      id: task.id,
      projectId: task.projectId,
      title: task.title,
      description: task.description,
      priority: task.priority,
      position: task.position,
      dueDate: task.dueDate,
      status: {
        id: task.status.id,
        name: task.status.name,
        color: task.status.color,
        order: task.status.order,
        isDefault: task.status.isDefault,
        isFinal: task.status.isFinal,
      },
      sprint: task.sprint
        ? {
            id: task.sprint.id,
            name: task.sprint.name,
            status: task.sprint.status,
          }
        : null,
      assignees: task.assignees.map((assignee) => ({
        id: assignee.id,
        user: assignee.user,
        createdAt: assignee.createdAt,
      })),
      createdBy: task.createdBy,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
      archivedAt: task.archivedAt,
    };
  }
}
