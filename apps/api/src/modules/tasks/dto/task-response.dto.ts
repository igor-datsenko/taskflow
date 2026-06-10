import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SprintStatus, TaskPriority } from '@prisma/client';

class TaskStatusSummaryDto {
  @ApiProperty({ example: 'status-id' })
  id!: string;

  @ApiProperty({ example: 'To Do' })
  name!: string;

  @ApiPropertyOptional({ example: '#64748b', nullable: true })
  color!: string | null;

  @ApiProperty({ example: 0 })
  order!: number;

  @ApiProperty({ example: true })
  isDefault!: boolean;

  @ApiProperty({ example: false })
  isFinal!: boolean;
}

class TaskSprintSummaryDto {
  @ApiProperty({ example: 'sprint-id' })
  id!: string;

  @ApiProperty({ example: 'Sprint 1' })
  name!: string;

  @ApiProperty({ enum: SprintStatus, example: SprintStatus.ACTIVE })
  status!: SprintStatus;
}

class TaskUserSummaryDto {
  @ApiProperty({ example: 'user-id' })
  id!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiPropertyOptional({ example: 'John', nullable: true })
  firstName!: string | null;

  @ApiPropertyOptional({ example: 'Doe', nullable: true })
  lastName!: string | null;
}

class TaskAssigneeDto {
  @ApiProperty({ example: 'task-assignee-id' })
  id!: string;

  @ApiProperty({ type: TaskUserSummaryDto })
  user!: TaskUserSummaryDto;

  @ApiProperty({ example: '2026-06-08T12:00:00.000Z' })
  createdAt!: Date;
}

export class TaskResponseDto {
  @ApiProperty({ example: 'task-id' })
  id!: string;

  @ApiProperty({ example: 'project-id' })
  projectId!: string;

  @ApiProperty({ example: 'Create login page' })
  title!: string;

  @ApiPropertyOptional({ example: 'Implement login form', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: TaskPriority, example: TaskPriority.MEDIUM })
  priority!: TaskPriority;

  @ApiProperty({ example: 0 })
  position!: number;

  @ApiPropertyOptional({ example: '2026-07-01T00:00:00.000Z', nullable: true })
  dueDate!: Date | null;

  @ApiProperty({ type: TaskStatusSummaryDto })
  status!: TaskStatusSummaryDto;

  @ApiPropertyOptional({ type: TaskSprintSummaryDto, nullable: true })
  sprint!: TaskSprintSummaryDto | null;

  @ApiProperty({ type: TaskAssigneeDto, isArray: true })
  assignees!: TaskAssigneeDto[];

  @ApiProperty({ type: TaskUserSummaryDto })
  createdBy!: TaskUserSummaryDto;

  @ApiProperty({ example: '2026-06-08T12:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-08T12:00:00.000Z' })
  updatedAt!: Date;

  @ApiPropertyOptional({ example: null, nullable: true })
  archivedAt!: Date | null;
}

export class DeleteTaskResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
