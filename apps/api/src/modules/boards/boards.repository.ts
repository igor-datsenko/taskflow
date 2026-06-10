import { Injectable } from '@nestjs/common';
import type { Board, Prisma, Project } from '@prisma/client';
// PrismaService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { PrismaService } from '../../infrastructure/database/prisma.service';
import type { ProjectMemberWithProject } from '../projects/projects.repository';

@Injectable()
export class BoardsRepository {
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

  countBoards(projectId: string): Promise<number> {
    return this.prisma.board.count({ where: { projectId } });
  }

  createBoard(input: Prisma.BoardUncheckedCreateInput): Promise<Board> {
    return this.prisma.$transaction(async (transaction) => {
      if (input.isDefault) {
        await transaction.board.updateMany({
          where: { projectId: input.projectId },
          data: { isDefault: false },
        });
      }

      return transaction.board.create({ data: input });
    });
  }

  listBoards(projectId: string): Promise<Board[]> {
    return this.prisma.board.findMany({
      where: { projectId, isArchived: false },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  }

  findBoardById(boardId: string): Promise<Board | null> {
    return this.prisma.board.findUnique({ where: { id: boardId } });
  }

  updateBoard(boardId: string, data: Prisma.BoardUncheckedUpdateInput): Promise<Board> {
    return this.prisma.board.update({ where: { id: boardId }, data });
  }

  archiveBoard(boardId: string): Promise<Board> {
    return this.prisma.board.update({
      where: { id: boardId },
      data: { isArchived: true, isDefault: false },
    });
  }

  setDefaultBoard(projectId: string, boardId: string): Promise<Board> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.board.updateMany({
        where: { projectId },
        data: { isDefault: false },
      });

      return transaction.board.update({
        where: { id: boardId },
        data: { isDefault: true, isArchived: false },
      });
    });
  }
}
