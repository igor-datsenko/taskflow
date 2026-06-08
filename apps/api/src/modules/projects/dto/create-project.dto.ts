import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class CreateProjectDto {
  @ApiProperty({ example: 'TaskFlow Platform', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: 'TASKFLOW', maxLength: 15, pattern: '^[A-Z0-9_]+$' })
  @IsString()
  @MaxLength(15)
  @Matches(/^[A-Z0-9_]+$/, {
    message: 'key must contain only uppercase letters, numbers, and underscores',
  })
  key!: string;

  @ApiPropertyOptional({ example: 'Main platform development', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}
