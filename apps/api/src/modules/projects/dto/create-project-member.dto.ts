import { ApiProperty } from '@nestjs/swagger';
import { ProjectRole } from '@prisma/client';
import { IsEnum, IsString } from 'class-validator';

export class CreateProjectMemberDto {
  @ApiProperty({ example: 'user-id' })
  @IsString()
  userId!: string;

  @ApiProperty({ enum: ProjectRole, example: ProjectRole.EDITOR })
  @IsEnum(ProjectRole)
  role!: ProjectRole;
}
