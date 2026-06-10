import { Injectable } from '@nestjs/common';
import type { Prisma, Project, TaskStatus } from '@prisma/client';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { ProjectMemberWithProject } from '../projects/projects.repository';

@Injectable()
export class TaskStatusesRepository {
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

  createStatus(input: Prisma.TaskStatusUncheckedCreateInput): Promise<TaskStatus> {
    return this.prisma.$transaction(async (transaction) => {
      if (input.isDefault) {
        await transaction.taskStatus.updateMany({ where: { projectId: input.projectId }, data: { isDefault: false } });
      }

      return transaction.taskStatus.create({ data: input });
    });
  }

  listStatuses(projectId: string): Promise<TaskStatus[]> {
    return this.prisma.taskStatus.findMany({ where: { projectId }, orderBy: { order: 'asc' } });
  }

  findStatusById(statusId: string): Promise<TaskStatus | null> {
    return this.prisma.taskStatus.findUnique({ where: { id: statusId } });
  }

  countFinalStatuses(projectId: string): Promise<number> {
    return this.prisma.taskStatus.count({ where: { projectId, isFinal: true } });
  }

  updateStatus(statusId: string, projectId: string, data: Prisma.TaskStatusUncheckedUpdateInput): Promise<TaskStatus> {
    return this.prisma.$transaction(async (transaction) => {
      if (data.isDefault === true) {
        await transaction.taskStatus.updateMany({ where: { projectId }, data: { isDefault: false } });
      }

      return transaction.taskStatus.update({ where: { id: statusId }, data });
    });
  }

  deleteStatus(statusId: string): Promise<TaskStatus> {
    return this.prisma.taskStatus.delete({ where: { id: statusId } });
  }

  reorderStatuses(projectId: string, statusIds: string[]): Promise<TaskStatus[]> {
    return this.prisma.$transaction(async (transaction) => {
      await Promise.all(
        statusIds.map((statusId, index) =>
          transaction.taskStatus.update({
            where: { id: statusId },
            data: { order: index },
          }),
        ),
      );

      return transaction.taskStatus.findMany({ where: { projectId }, orderBy: { order: 'asc' } });
    });
  }
}
