import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SprintStatus } from '@prisma/client';

export class SprintResponseDto {
  @ApiProperty({ example: 'sprint-id' })
  id!: string;

  @ApiProperty({ example: 'project-id' })
  projectId!: string;

  @ApiProperty({ example: 'Sprint 1' })
  name!: string;

  @ApiPropertyOptional({ example: 'Ship the workspace dashboard', nullable: true })
  goal!: string | null;

  @ApiProperty({ enum: SprintStatus, example: SprintStatus.PLANNED })
  status!: SprintStatus;

  @ApiPropertyOptional({ example: '2026-06-08T10:00:00.000Z', nullable: true })
  startDate!: Date | null;

  @ApiPropertyOptional({ example: '2026-06-22T10:00:00.000Z', nullable: true })
  endDate!: Date | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  completedAt!: Date | null;

  @ApiProperty({ example: 'user-id' })
  createdById!: string;

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  updatedAt!: Date;
}

export class DeleteSprintResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
