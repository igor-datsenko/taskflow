import { ApiPropertyOptional } from '@nestjs/swagger';
import { SprintStatus } from '@prisma/client';
import { IsEnum, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateSprintDto {
  @ApiPropertyOptional({ example: 'Sprint 1', minLength: 2, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ example: 'Ship the workspace dashboard', maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  goal?: string;

  @ApiPropertyOptional({ enum: SprintStatus, example: SprintStatus.PLANNED })
  @IsOptional()
  @IsEnum(SprintStatus)
  status?: SprintStatus;

  @ApiPropertyOptional({ example: '2026-06-08T10:00:00.000Z', nullable: true })
  @IsOptional()
  @IsISO8601()
  startDate?: string;

  @ApiPropertyOptional({ example: '2026-06-22T10:00:00.000Z', nullable: true })
  @IsOptional()
  @IsISO8601()
  endDate?: string;
}
