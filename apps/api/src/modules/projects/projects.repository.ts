import { Injectable } from '@nestjs/common';
import type { Prisma, Project, ProjectMember, ProjectRole, WorkspaceMember } from '@prisma/client';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';

type ProjectWithMembersCount = Project & {
  _count: {
    members: number;
  };
};

type ProjectMemberWithProject = ProjectMember & {
  project: ProjectWithMembersCount;
};

type ProjectMemberWithUser = ProjectMember & {
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
};

@Injectable()
export class ProjectsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findWorkspaceMembership(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    return this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });
  }

  findProjectById(projectId: string): Promise<Project | null> {
    return this.prisma.project.findUnique({
      where: { id: projectId },
    });
  }

  findProjectByWorkspaceAndKey(workspaceId: string, key: string): Promise<Project | null> {
    return this.prisma.project.findUnique({
      where: {
        workspaceId_key: {
          workspaceId,
          key,
        },
      },
    });
  }

  createWithOwner(input: {
    workspaceId: string;
    name: string;
    key: string;
    description?: string;
    createdById: string;
  }): Promise<{ project: Project; member: ProjectMember }> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.project.create({
        data: {
          workspaceId: input.workspaceId,
          name: input.name,
          key: input.key,
          description: input.description,
          createdById: input.createdById,
        },
      });
      const member = await transaction.projectMember.create({
        data: {
          projectId: project.id,
          userId: input.createdById,
          role: 'OWNER',
        },
      });

      await transaction.board.create({
        data: {
          projectId: project.id,
          name: 'Main Board',
          type: 'KANBAN',
          isDefault: true,
          createdById: input.createdById,
        },
      });

      await transaction.taskStatus.createMany({
        data: [
          {
            projectId: project.id,
            name: 'To Do',
            order: 0,
            isDefault: true,
            isFinal: false,
          },
          {
            projectId: project.id,
            name: 'In Progress',
            order: 1,
            isDefault: false,
            isFinal: false,
          },
          {
            projectId: project.id,
            name: 'Done',
            order: 2,
            isDefault: false,
            isFinal: true,
          },
        ],
      });

      return { project, member };
    });
  }

  listForUser(workspaceId: string, userId: string): Promise<ProjectMemberWithProject[]> {
    return this.prisma.projectMember.findMany({
      where: {
        userId,
        project: {
          workspaceId,
        },
      },
      include: {
        project: {
          include: {
            _count: {
              select: { members: true },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  findProjectMembership(projectId: string, userId: string): Promise<ProjectMemberWithProject | null> {
    return this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
      include: {
        project: {
          include: {
            _count: {
              select: { members: true },
            },
          },
        },
      },
    });
  }

  updateProject(projectId: string, data: Prisma.ProjectUpdateInput): Promise<ProjectWithMembersCount> {
    return this.prisma.project.update({
      where: { id: projectId },
      data,
      include: {
        _count: {
          select: { members: true },
        },
      },
    });
  }

  archiveProject(projectId: string): Promise<Project> {
    return this.prisma.project.update({
      where: { id: projectId },
      data: { isArchived: true },
    });
  }

  listMembers(projectId: string): Promise<ProjectMemberWithUser[]> {
    return this.prisma.projectMember.findMany({
      where: { projectId },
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
    });
  }

  findMemberById(memberId: string): Promise<ProjectMember | null> {
    return this.prisma.projectMember.findUnique({
      where: { id: memberId },
    });
  }

  findMemberByProjectAndUser(projectId: string, userId: string): Promise<ProjectMember | null> {
    return this.prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId,
        },
      },
    });
  }

  createMember(input: {
    projectId: string;
    userId: string;
    role: ProjectRole;
  }): Promise<ProjectMemberWithUser> {
    return this.prisma.projectMember.create({
      data: input,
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
    });
  }

  updateMemberRole(memberId: string, role: ProjectRole): Promise<ProjectMember> {
    return this.prisma.projectMember.update({
      where: { id: memberId },
      data: { role },
    });
  }

  deleteMember(memberId: string): Promise<ProjectMember> {
    return this.prisma.projectMember.delete({
      where: { id: memberId },
    });
  }

  countOwners(projectId: string): Promise<number> {
    return this.prisma.projectMember.count({
      where: {
        projectId,
        role: 'OWNER',
      },
    });
  }
}

export type { ProjectMemberWithProject, ProjectMemberWithUser, ProjectWithMembersCount };
