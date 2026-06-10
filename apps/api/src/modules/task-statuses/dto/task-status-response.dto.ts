import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TaskStatusResponseDto {
  @ApiProperty({ example: 'status-id' })
  id!: string;

  @ApiProperty({ example: 'project-id' })
  projectId!: string;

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

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  updatedAt!: Date;
}

export class DeleteTaskStatusResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
