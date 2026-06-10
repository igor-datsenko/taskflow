import { describe, expect, it, jest } from '@jest/globals';
import { ProjectsRepository } from './projects.repository';

describe('ProjectsRepository', () => {
  it('creates default board and statuses when creating a project', async () => {
    const project = { id: 'project-1' };
    const member = { id: 'member-1' };
    const transaction = {
      project: { create: jest.fn().mockResolvedValue(project as never) },
      projectMember: { create: jest.fn().mockResolvedValue(member as never) },
      board: { create: jest.fn().mockResolvedValue({ id: 'board-1' } as never) },
      taskStatus: { createMany: jest.fn().mockResolvedValue({ count: 3 } as never) },
    };
    const prisma = {
      $transaction: jest.fn(async (callback: (tx: typeof transaction) => unknown) => callback(transaction)),
    };
    const repository = new ProjectsRepository(prisma as never);

    await repository.createWithOwner({
      workspaceId: 'workspace-1',
      name: 'TaskFlow Platform',
      key: 'TASKFLOW',
      description: 'Main platform development',
      createdById: 'user-1',
    });

    expect(transaction.board.create).toHaveBeenCalledWith({
      data: {
        projectId: 'project-1',
        name: 'Main Board',
        type: 'KANBAN',
        isDefault: true,
        createdById: 'user-1',
      },
    });
    expect(transaction.taskStatus.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ projectId: 'project-1', name: 'To Do', order: 0, isDefault: true, isFinal: false }),
        expect.objectContaining({ projectId: 'project-1', name: 'In Progress', order: 1, isDefault: false, isFinal: false }),
        expect.objectContaining({ projectId: 'project-1', name: 'Done', order: 2, isDefault: false, isFinal: true }),
      ],
    });
  });
});
