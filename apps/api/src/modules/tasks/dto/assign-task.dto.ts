import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignTaskDto {
  @ApiProperty({ example: 'user-id' })
  @IsUUID()
  userId!: string;
}
