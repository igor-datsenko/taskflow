import { Injectable } from '@nestjs/common';
import type { Prisma, Project, ProjectMember, Sprint, Task, TaskAssignee, TaskStatus } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { ProjectMemberWithProject } from '../projects/projects.repository';
import type { ListTasksQueryDto } from './dto/list-tasks-query.dto';

const taskInclude = {
  status: true,
  sprint: true,
  createdBy: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  },
  assignees: {
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: {
      createdAt: 'asc',
    },
  },
} satisfies Prisma.TaskInclude;

type TaskWithRelations = Prisma.TaskGetPayload<{ include: typeof taskInclude }>;

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProjectById(projectId: string): Promise<Project | null> {
    return this.prisma.project.findUnique({ where: { id: projectId } });
  }

  findProjectMembership(projectId: string, userId: string): Promise<ProjectMemberWithProject | null> {
    return this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: { include: { _count: { select: { members: true } } } } },
    });
  }

  findProjectMember(projectId: string, userId: string): Promise<ProjectMember | null> {
    return this.prisma.projectMember.findUnique({ where: { projectId_userId: { projectId, userId } } });
  }

  findStatusById(statusId: string): Promise<TaskStatus | null> {
    return this.prisma.taskStatus.findUnique({ where: { id: statusId } });
  }

  findDefaultStatus(projectId: string): Promise<TaskStatus | null> {
    return this.prisma.taskStatus.findFirst({ where: { projectId, isDefault: true } });
  }

  findSprintById(sprintId: string): Promise<Sprint | null> {
    return this.prisma.sprint.findUnique({ where: { id: sprintId } });
  }

  countActiveTasksInStatus(projectId: string, statusId: string): Promise<number> {
    return this.prisma.task.count({ where: { projectId, statusId, archivedAt: null } });
  }

  createTask(input: Prisma.TaskUncheckedCreateInput): Promise<TaskWithRelations> {
    return this.prisma.task.create({ data: input, include: taskInclude });
  }

  listTasks(projectId: string, filters: ListTasksQueryDto): Promise<TaskWithRelations[]> {
    return this.prisma.task.findMany({
      where: this.toTaskWhere(projectId, filters),
      include: taskInclude,
      orderBy: [{ status: { order: 'asc' } }, { position: 'asc' }, { createdAt: 'asc' }],
    });
  }

  findTaskById(taskId: string): Promise<TaskWithRelations | null> {
    return this.prisma.task.findUnique({ where: { id: taskId }, include: taskInclude });
  }

  updateTask(taskId: string, data: Prisma.TaskUncheckedUpdateInput): Promise<TaskWithRelations> {
    return this.prisma.task.update({ where: { id: taskId }, data, include: taskInclude });
  }

  archiveTask(taskId: string, archivedAt: Date): Promise<Task> {
    return this.prisma.task.update({ where: { id: taskId }, data: { archivedAt } });
  }

  moveTask(projectId: string, taskId: string, statusId: string, position: number): Promise<TaskWithRelations> {
    return this.prisma.$transaction(async (transaction) => {
      const task = await transaction.task.findUniqueOrThrow({ where: { id: taskId } });
      const previousStatusId = task.statusId;
      const isSameStatus = previousStatusId === statusId;

      const destinationTasks = await transaction.task.findMany({
        where: {
          projectId,
          statusId,
          archivedAt: null,
          id: { not: taskId },
        },
        orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
      });
      const clampedPosition = Math.max(0, Math.min(position, destinationTasks.length));
      const destinationOrder = [...destinationTasks];
      destinationOrder.splice(clampedPosition, 0, { ...task, statusId, position: clampedPosition });

      if (!isSameStatus) {
        const sourceTasks = await transaction.task.findMany({
          where: {
            projectId,
            statusId: previousStatusId,
            archivedAt: null,
            id: { not: taskId },
          },
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
        });

        await Promise.all(
          sourceTasks.map((sourceTask, index) =>
            transaction.task.update({ where: { id: sourceTask.id }, data: { position: index } }),
          ),
        );
      }

      await Promise.all(
        destinationOrder.map((destinationTask, index) =>
          transaction.task.update({
            where: { id: destinationTask.id },
            data: { statusId, position: index },
          }),
        ),
      );

      return transaction.task.findUniqueOrThrow({ where: { id: taskId }, include: taskInclude });
    });
  }

  createAssignee(taskId: string, userId: string): Promise<TaskAssignee> {
    return this.prisma.taskAssignee.create({ data: { taskId, userId } });
  }

  deleteAssignee(taskId: string, userId: string): Promise<Prisma.BatchPayload> {
    return this.prisma.taskAssignee.deleteMany({ where: { taskId, userId } });
  }

  isUniqueError(error: unknown): boolean {
    return error instanceof PrismaClientKnownRequestError && error.code === 'P2002';
  }

  private toTaskWhere(projectId: string, filters: ListTasksQueryDto): Prisma.TaskWhereInput {
    const where: Prisma.TaskWhereInput = { projectId };

    if (!filters.includeArchived) where.archivedAt = null;
    if (filters.statusId) where.statusId = filters.statusId;
    if (filters.sprintId) where.sprintId = filters.sprintId;
    if (filters.priority) where.priority = filters.priority;
    if (filters.assigneeId) where.assignees = { some: { userId: filters.assigneeId } };
    if (filters.search?.trim()) {
      const search = filters.search.trim();
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    return where;
  }
}

export type { TaskWithRelations };
