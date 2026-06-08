import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProjectRole } from '@prisma/client';

export class ProjectResponseDto {
  @ApiProperty({ example: 'project-id' })
  id!: string;

  @ApiProperty({ example: 'TaskFlow Platform' })
  name!: string;

  @ApiProperty({ example: 'TASKFLOW' })
  key!: string;

  @ApiPropertyOptional({ example: 'Main platform development', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: ProjectRole, example: ProjectRole.OWNER })
  role!: ProjectRole;
}

export class ProjectListItemDto {
  @ApiProperty({ example: 'project-id' })
  id!: string;

  @ApiProperty({ example: 'TaskFlow Platform' })
  name!: string;

  @ApiProperty({ example: 'TASKFLOW' })
  key!: string;

  @ApiPropertyOptional({ example: 'Main platform development', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: ProjectRole, example: ProjectRole.EDITOR })
  currentUserRole!: ProjectRole;

  @ApiProperty({ example: 3 })
  membersCount!: number;

  @ApiProperty({ example: false })
  isArchived!: boolean;

  @ApiProperty({ example: '2026-06-07T11:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-07T11:00:00.000Z' })
  updatedAt!: Date;
}

export class ProjectDetailDto extends ProjectListItemDto {
  @ApiPropertyOptional({ example: '#2563eb', nullable: true })
  color!: string | null;

  @ApiPropertyOptional({ example: 'rocket', nullable: true })
  icon!: string | null;

  @ApiProperty({ example: 'workspace-id' })
  workspaceId!: string;

  @ApiProperty({ example: 'user-id' })
  createdById!: string;
}

export class ProjectMemberDto {
  @ApiProperty({ example: 'project-member-id' })
  id!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiPropertyOptional({ example: 'John', nullable: true })
  firstName!: string | null;

  @ApiPropertyOptional({ example: 'Doe', nullable: true })
  lastName!: string | null;

  @ApiProperty({ enum: ProjectRole, example: ProjectRole.EDITOR })
  role!: ProjectRole;
}

export class DeleteProjectResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
