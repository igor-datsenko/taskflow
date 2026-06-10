import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsString } from 'class-validator';

export class ReorderTaskStatusesDto {
  @ApiProperty({ example: ['status-todo', 'status-progress', 'status-done'], type: [String] })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  statusIds!: string[];
}
