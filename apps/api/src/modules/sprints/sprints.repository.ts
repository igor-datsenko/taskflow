import { Injectable } from '@nestjs/common';
import type { Prisma, Project, Sprint } from '@prisma/client';
import { SprintStatus } from '@prisma/client';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { ProjectMemberWithProject } from '../projects/projects.repository';

@Injectable()
export class SprintsRepository {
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

  createSprint(input: Prisma.SprintUncheckedCreateInput): Promise<Sprint> {
    return this.prisma.sprint.create({ data: input });
  }

  listSprints(projectId: string): Promise<Sprint[]> {
    return this.prisma.sprint.findMany({
      where: { projectId },
      orderBy: [{ createdAt: 'asc' }],
    });
  }

  findSprintById(sprintId: string): Promise<Sprint | null> {
    return this.prisma.sprint.findUnique({ where: { id: sprintId } });
  }

  findActiveSprint(projectId: string): Promise<Sprint | null> {
    return this.prisma.sprint.findFirst({
      where: { projectId, status: SprintStatus.ACTIVE },
    });
  }

  updateSprint(sprintId: string, data: Prisma.SprintUncheckedUpdateInput): Promise<Sprint> {
    return this.prisma.sprint.update({ where: { id: sprintId }, data });
  }

  cancelSprint(sprintId: string): Promise<Sprint> {
    return this.prisma.sprint.update({
      where: { id: sprintId },
      data: { status: SprintStatus.CANCELLED },
    });
  }
}
