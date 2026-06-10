import { Module } from '@nestjs/common';
import { TaskStatusesController } from './task-statuses.controller';
import { TaskStatusesRepository } from './task-statuses.repository';
import { TaskStatusesService } from './task-statuses.service';

@Module({
  controllers: [TaskStatusesController],
  providers: [TaskStatusesService, TaskStatusesRepository],
})
export class TaskStatusesModule {}
