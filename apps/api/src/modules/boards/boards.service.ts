import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Board, Prisma } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import type { CurrentUser } from '../auth/types/current-user.type';
import { RequireProjectEditor } from '../projects/guards/require-project-editor.guard';
import { RequireProjectMember } from '../projects/guards/require-project-member.guard';
import { RequireProjectOwner } from '../projects/guards/require-project-owner.guard';
import type { CreateBoardDto } from './dto/create-board.dto';
import type { UpdateBoardDto } from './dto/update-board.dto';
import type { BoardResponseDto } from './dto/board-response.dto';
// BoardsRepository is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { BoardsRepository } from './boards.repository';

@Injectable()
export class BoardsService {
  constructor(private readonly boardsRepository: BoardsRepository) {}

  async createBoard(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    input: CreateBoardDto,
  ): Promise<BoardResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const existingBoardsCount = await this.boardsRepository.countBoards(projectId);
    const isDefault = input.isDefault ?? existingBoardsCount === 0;

    try {
      const board = await this.boardsRepository.createBoard({
        projectId,
        name: input.name.trim(),
        description: this.normalizeOptionalString(input.description),
        type: input.type,
        isDefault,
        createdById: currentUser.id,
      });

      return this.toBoardResponse(board);
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'Board name already exists in project');
      throw error;
    }
  }

  async listBoards(currentUser: CurrentUser, workspaceId: string, projectId: string): Promise<BoardResponseDto[]> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const boards = await this.boardsRepository.listBoards(projectId);

    return boards.map((board) => this.toBoardResponse(board));
  }

  async getBoard(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    boardId: string,
  ): Promise<BoardResponseDto> {
    RequireProjectMember(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const board = await this.requireBoardInProject(projectId, boardId);

    return this.toBoardResponse(board);
  }

  async updateBoard(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    boardId: string,
    input: UpdateBoardDto,
  ): Promise<BoardResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireBoardInProject(projectId, boardId);
    const data: Prisma.BoardUncheckedUpdateInput = {};

    if (input.name !== undefined) data.name = input.name.trim();
    if (input.description !== undefined) data.description = this.normalizeOptionalString(input.description) ?? null;
    if (input.type !== undefined) data.type = input.type;
    if (input.isArchived !== undefined) data.isArchived = input.isArchived;

    try {
      const board = await this.boardsRepository.updateBoard(boardId, data);
      return this.toBoardResponse(board);
    } catch (error: unknown) {
      this.throwConflictForUniqueError(error, 'Board name already exists in project');
      throw error;
    }
  }

  async archiveBoard(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    boardId: string,
  ): Promise<{ success: true }> {
    RequireProjectOwner(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    await this.requireBoardInProject(projectId, boardId);
    await this.boardsRepository.archiveBoard(boardId);

    return { success: true };
  }

  async setDefaultBoard(
    currentUser: CurrentUser,
    workspaceId: string,
    projectId: string,
    boardId: string,
  ): Promise<BoardResponseDto> {
    RequireProjectEditor(await this.getProjectMembershipInWorkspace(currentUser.id, workspaceId, projectId));
    const existingBoard = await this.requireBoardInProject(projectId, boardId);

    if (existingBoard.isArchived) {
      throw new ConflictException('Archived board cannot be set as default');
    }

    const board = await this.boardsRepository.setDefaultBoard(projectId, boardId);
    return this.toBoardResponse(board);
  }

  private async getProjectMembershipInWorkspace(userId: string, workspaceId: string, projectId: string) {
    const project = await this.boardsRepository.findProjectById(projectId);

    if (!project || project.workspaceId !== workspaceId) {
      throw new NotFoundException('Project not found');
    }

    return this.boardsRepository.findProjectMembership(projectId, userId);
  }

  private async requireBoardInProject(projectId: string, boardId: string): Promise<Board> {
    const board = await this.boardsRepository.findBoardById(boardId);

    if (!board || board.projectId !== projectId) {
      throw new NotFoundException('Board not found');
    }

    return board;
  }

  private normalizeOptionalString(value: string | undefined): string | undefined {
    const trimmed = value?.trim();

    return trimmed ? trimmed : undefined;
  }

  private toBoardResponse(board: Board): BoardResponseDto {
    return {
      id: board.id,
      projectId: board.projectId,
      name: board.name,
      description: board.description,
      type: board.type,
      isDefault: board.isDefault,
      isArchived: board.isArchived,
      createdById: board.createdById,
      createdAt: board.createdAt,
      updatedAt: board.updatedAt,
    };
  }

  private throwConflictForUniqueError(error: unknown, message: string): void {
    if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException(message);
    }
  }
}
