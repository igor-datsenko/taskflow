import { Injectable } from '@nestjs/common';
import type { Prisma, Workspace, WorkspaceInvitation, WorkspaceMember, WorkspaceRole } from '@prisma/client';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';

type WorkspaceMemberWithUser = WorkspaceMember & {
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
};

type WorkspaceWithCounts = Workspace & {
  _count: {
    members: number;
    projects: number;
  };
};

type WorkspaceMemberWithWorkspace = WorkspaceMember & {
  workspace: WorkspaceWithCounts;
};

@Injectable()
export class WorkspacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findBySlug(slug: string): Promise<Workspace | null> {
    return this.prisma.workspace.findUnique({
      where: { slug },
    });
  }

  findWorkspaceById(workspaceId: string): Promise<Workspace | null> {
    return this.prisma.workspace.findUnique({
      where: { id: workspaceId },
    });
  }

  createWithOwner(input: {
    name: string;
    slug: string;
    description?: string;
    createdById: string;
  }): Promise<{ workspace: Workspace; member: WorkspaceMember }> {
    return this.prisma.$transaction(async (transaction) => {
      const workspace = await transaction.workspace.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description,
          createdById: input.createdById,
        },
      });
      const member = await transaction.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: input.createdById,
          role: 'OWNER',
        },
      });

      return { workspace, member };
    });
  }

  findMembership(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    return this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
    });
  }

  findMembershipWithWorkspace(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMemberWithWorkspace | null> {
    return this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
      include: {
        workspace: {
          include: {
            _count: {
              select: { members: true, projects: true },
            },
          },
        },
      },
    });
  }

  listForUser(userId: string): Promise<WorkspaceMemberWithWorkspace[]> {
    return this.prisma.workspaceMember.findMany({
      where: { userId },
      include: {
        workspace: {
          include: {
            _count: {
              select: { members: true, projects: true },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  updateWorkspace(
    workspaceId: string,
    data: Prisma.WorkspaceUpdateInput,
  ): Promise<WorkspaceWithCounts> {
    return this.prisma.workspace.update({
      where: { id: workspaceId },
      data,
      include: {
        _count: {
          select: { members: true, projects: true },
        },
      },
    });
  }

  deleteWorkspace(workspaceId: string): Promise<Workspace> {
    return this.prisma.workspace.delete({
      where: { id: workspaceId },
    });
  }

  countActiveProjects(workspaceId: string): Promise<number> {
    return this.prisma.project.count({
      where: {
        workspaceId,
        isArchived: false,
      },
    });
  }

  listMembers(workspaceId: string): Promise<WorkspaceMemberWithUser[]> {
    return this.prisma.workspaceMember.findMany({
      where: { workspaceId },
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

  findMemberById(memberId: string): Promise<WorkspaceMember | null> {
    return this.prisma.workspaceMember.findUnique({
      where: { id: memberId },
    });
  }

  findMemberByWorkspaceAndEmail(
    workspaceId: string,
    email: string,
  ): Promise<WorkspaceMemberWithUser | null> {
    return this.prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        user: {
          email,
        },
      },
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

  updateMemberRole(memberId: string, role: WorkspaceRole): Promise<WorkspaceMember> {
    return this.prisma.workspaceMember.update({
      where: { id: memberId },
      data: { role },
    });
  }

  deleteMember(memberId: string): Promise<WorkspaceMember> {
    return this.prisma.$transaction(async (transaction) => {
      const member = await transaction.workspaceMember.findUniqueOrThrow({
        where: { id: memberId },
      });

      await transaction.projectMember.deleteMany({
        where: {
          userId: member.userId,
          project: {
            workspaceId: member.workspaceId,
          },
        },
      });

      return transaction.workspaceMember.delete({
        where: { id: memberId },
      });
    });
  }

  countOwners(workspaceId: string): Promise<number> {
    return this.prisma.workspaceMember.count({
      where: {
        workspaceId,
        role: 'OWNER',
      },
    });
  }

  findActiveInvitation(workspaceId: string, email: string, now: Date): Promise<WorkspaceInvitation | null> {
    return this.prisma.workspaceInvitation.findFirst({
      where: {
        workspaceId,
        email,
        acceptedAt: null,
        expiresAt: {
          gt: now,
        },
      },
    });
  }

  createInvitation(input: {
    workspaceId: string;
    email: string;
    role: WorkspaceRole;
    token: string;
    expiresAt: Date;
    invitedById: string;
  }): Promise<WorkspaceInvitation> {
    return this.prisma.workspaceInvitation.create({
      data: input,
    });
  }

  listInvitations(workspaceId: string): Promise<WorkspaceInvitation[]> {
    return this.prisma.workspaceInvitation.findMany({
      where: { workspaceId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  findInvitationByToken(token: string): Promise<WorkspaceInvitation | null> {
    return this.prisma.workspaceInvitation.findUnique({
      where: { token },
    });
  }

  acceptInvitation(input: {
    invitationId: string;
    workspaceId: string;
    userId: string;
    role: WorkspaceRole;
    acceptedAt: Date;
  }): Promise<WorkspaceInvitation> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.workspaceMember.create({
        data: {
          workspaceId: input.workspaceId,
          userId: input.userId,
          role: input.role,
        },
      });

      return transaction.workspaceInvitation.update({
        where: { id: input.invitationId },
        data: { acceptedAt: input.acceptedAt },
      });
    });
  }
}

export type { WorkspaceMemberWithUser, WorkspaceMemberWithWorkspace, WorkspaceWithCounts };
