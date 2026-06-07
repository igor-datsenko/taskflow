import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class AcceptWorkspaceInvitationDto {
  @ApiProperty({ example: 'invitation-token' })
  @IsString()
  @MinLength(1)
  token!: string;
}
