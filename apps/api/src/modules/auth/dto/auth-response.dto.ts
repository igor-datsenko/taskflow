import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserProfileDto {
  @ApiProperty({ example: '4fdb9cbb-bf4c-4a08-a9f9-4e96b4373a3e' })
  id!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiProperty({ example: 'John', nullable: true })
  firstName!: string | null;

  @ApiProperty({ example: 'Doe', nullable: true })
  lastName!: string | null;

  @ApiProperty({ enum: UserRole, example: UserRole.MEMBER })
  role!: UserRole;

  @ApiProperty({ example: '2026-06-05T20:45:00.000Z' })
  createdAt!: Date;
}

export class AuthTokensDto {
  @ApiProperty({ example: 'access-token' })
  accessToken!: string;

  @ApiProperty({ example: 'refresh-token' })
  refreshToken!: string;
}

export class AuthResponseDto {
  @ApiProperty({ type: UserProfileDto })
  user!: UserProfileDto;

  @ApiProperty({ type: AuthTokensDto })
  tokens!: AuthTokensDto;
}

export class LogoutResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;
}
