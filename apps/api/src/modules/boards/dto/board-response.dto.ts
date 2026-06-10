import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BoardType } from '@prisma/client';

export class BoardResponseDto {
  @ApiProperty({ example: 'board-id' })
  id!: string;

  @ApiProperty({ example: 'project-id' })
  projectId!: string;

  @ApiProperty({ example: 'Main Board' })
  name!: string;

  @ApiPropertyOptional({ example: 'Primary delivery board', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: BoardType, example: BoardType.KANBAN })
  type!: BoardType;

  @ApiProperty({ example: true })
  isDefault!: boolean;

  @ApiProperty({ example: false })
  isArchived!: boolean;

  @ApiProperty({ example: 'user-id' })
  createdById!: string;

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-08T10:00:00.000Z' })
  updatedAt!: Date;
}

export class DeleteBoardResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
