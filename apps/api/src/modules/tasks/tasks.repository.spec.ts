import { TaskPriority } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import { TasksRepository } from './tasks.repository';

describe('TasksRepository', () => {
  it('hides archived tasks by default', async () => {
    const findMany = jest.fn().mockResolvedValue([] as never);
    const repository = new TasksRepository({ task: { findMany } } as never);

    await repository.listTasks('project-1', {});

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ projectId: 'project-1', archivedAt: null }),
      }),
    );
  });

  it('does not hide archived tasks when includeArchived is true', async () => {
    const findMany = jest.fn().mockResolvedValue([] as never);
    const repository = new TasksRepository({ task: { findMany } } as never);

    await repository.listTasks('project-1', { includeArchived: true, priority: TaskPriority.MEDIUM });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { projectId: 'project-1', priority: TaskPriority.MEDIUM },
      }),
    );
  });
});
