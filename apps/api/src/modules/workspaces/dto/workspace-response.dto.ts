import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkspaceRole } from '@prisma/client';

export class WorkspaceResponseDto {
  @ApiProperty({ example: '4fdb9cbb-bf4c-4a08-a9f9-4e96b4373a3e' })
  id!: string;

  @ApiProperty({ example: 'My Workspace' })
  name!: string;

  @ApiProperty({ example: 'my-workspace' })
  slug!: string;

  @ApiPropertyOptional({ example: 'Optional description', nullable: true })
  description!: string | null;

  @ApiProperty({ enum: WorkspaceRole, example: WorkspaceRole.OWNER })
  currentUserRole!: WorkspaceRole;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  updatedAt!: Date;
}

export class WorkspaceListItemDto extends WorkspaceResponseDto {
  @ApiProperty({ example: 3 })
  membersCount!: number;

  @ApiProperty({ example: 5 })
  projectsCount!: number;
}

export class WorkspaceDetailDto extends WorkspaceListItemDto {}

export class WorkspaceMemberDto {
  @ApiProperty({ example: 'member-id' })
  id!: string;

  @ApiProperty({ example: 'workspace-id' })
  workspaceId!: string;

  @ApiProperty({ example: 'user-id' })
  userId!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiPropertyOptional({ example: 'John', nullable: true })
  firstName!: string | null;

  @ApiPropertyOptional({ example: 'Doe', nullable: true })
  lastName!: string | null;

  @ApiProperty({ enum: WorkspaceRole, example: WorkspaceRole.MEMBER })
  role!: WorkspaceRole;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  updatedAt!: Date;
}

export class WorkspaceInvitationDto {
  @ApiProperty({ example: 'invitation-id' })
  id!: string;

  @ApiProperty({ example: 'workspace-id' })
  workspaceId!: string;

  @ApiProperty({ example: 'person@example.com' })
  email!: string;

  @ApiProperty({ enum: WorkspaceRole, example: WorkspaceRole.MEMBER })
  role!: WorkspaceRole;

  @ApiProperty({ example: 'invitation-token' })
  token!: string;

  @ApiProperty({ example: '2026-06-13T11:00:00.000Z' })
  expiresAt!: Date;

  @ApiPropertyOptional({ example: null, nullable: true })
  acceptedAt!: Date | null;

  @ApiProperty({ example: 'user-id' })
  invitedById!: string;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-06-06T11:00:00.000Z' })
  updatedAt!: Date;
}

export class DeleteWorkspaceResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
