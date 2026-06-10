import { ForbiddenException } from '@nestjs/common';
import { BoardType, type Board, type Project, type ProjectMember, type UserRole } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { ProjectMemberWithProject } from '../projects/projects.repository';
import type { BoardsRepository } from './boards.repository';
import { BoardsService } from './boards.service';

const createdAt = new Date('2026-06-08T10:00:00.000Z');
const updatedAt = new Date('2026-06-08T10:15:00.000Z');

type MockBoardsRepository = Pick<BoardsRepository, 'archiveBoard' | 'countBoards' | 'createBoard' | 'findBoardById' | 'findProjectById' | 'findProjectMembership' | 'listBoards' | 'setDefaultBoard' | 'updateBoard'>;

function createRepositoryMock(): jest.Mocked<MockBoardsRepository> {
  return {
    archiveBoard: jest.fn(),
    countBoards: jest.fn(),
    createBoard: jest.fn(),
    findBoardById: jest.fn(),
    findProjectById: jest.fn(),
    findProjectMembership: jest.fn(),
    listBoards: jest.fn(),
    setDefaultBoard: jest.fn(),
    updateBoard: jest.fn(),
  };
}

function createCurrentUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return { id: 'user-1', email: 'user@example.com', role: 'MEMBER' as UserRole, ...overrides };
}

function createProject(overrides: Partial<Project> = {}): Project {
  return { id: 'project-1', workspaceId: 'workspace-1', name: 'Project', key: 'PROJECT', description: null, color: null, icon: null, isArchived: false, createdById: 'user-1', createdAt, updatedAt, ...overrides };
}

function createMembership(role: ProjectMember['role']): ProjectMemberWithProject {
  return { id: 'member-1', projectId: 'project-1', userId: 'user-1', role, createdAt, updatedAt, project: { ...createProject(), _count: { members: 1 } } };
}

function createBoard(overrides: Partial<Board> = {}): Board {
  return { id: 'board-1', projectId: 'project-1', name: 'Main Board', description: null, type: BoardType.KANBAN, isDefault: true, isArchived: false, createdById: 'user-1', createdAt, updatedAt, ...overrides };
}

describe('BoardsService', () => {
  it('makes the first board default', async () => {
    const repository = createRepositoryMock();
    const service = new BoardsService(repository as unknown as BoardsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.countBoards.mockResolvedValue(0);
    repository.createBoard.mockResolvedValue(createBoard());

    await service.createBoard(createCurrentUser(), 'workspace-1', 'project-1', { name: 'Main Board', type: BoardType.KANBAN });

    expect(repository.createBoard).toHaveBeenCalledWith(expect.objectContaining({ isDefault: true }));
  });

  it('switches the default board', async () => {
    const repository = createRepositoryMock();
    const service = new BoardsService(repository as unknown as BoardsRepository);
    const board = createBoard({ id: 'board-2', isDefault: false });

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('EDITOR'));
    repository.findBoardById.mockResolvedValue(board);
    repository.setDefaultBoard.mockResolvedValue({ ...board, isDefault: true });

    const result = await service.setDefaultBoard(createCurrentUser(), 'workspace-1', 'project-1', 'board-2');

    expect(repository.setDefaultBoard).toHaveBeenCalledWith('project-1', 'board-2');
    expect(result.isDefault).toBe(true);
  });

  it('rejects viewers managing boards', async () => {
    const repository = createRepositoryMock();
    const service = new BoardsService(repository as unknown as BoardsRepository);

    repository.findProjectById.mockResolvedValue(createProject());
    repository.findProjectMembership.mockResolvedValue(createMembership('VIEWER'));

    await expect(service.createBoard(createCurrentUser(), 'workspace-1', 'project-1', { name: 'Roadmap', type: BoardType.ROADMAP })).rejects.toBeInstanceOf(ForbiddenException);
  });
});
