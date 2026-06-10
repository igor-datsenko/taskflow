import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { CurrentUserDecorator } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { CurrentUser } from '../auth/types/current-user.type';
// DTO classes are used as runtime validation and Swagger metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { AssignTaskDto } from './dto/assign-task.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateTaskDto } from './dto/create-task.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ListTasksQueryDto } from './dto/list-tasks-query.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { MoveTaskDto } from './dto/move-task.dto';
import { DeleteTaskResponseDto, TaskResponseDto } from './dto/task-response.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateTaskDto } from './dto/update-task.dto';
// TasksService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { TasksService } from './tasks.service';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@ApiTags('Tasks')
@Controller('workspaces/:workspaceId/projects/:projectId/tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  @ApiCreatedResponse({ type: TaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task status or sprint not found.' })
  createTask(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() body: CreateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.createTask(currentUser, workspaceId, projectId, body);
  }

  @Get()
  @ApiOkResponse({ type: TaskResponseDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  listTasks(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Query() query: ListTasksQueryDto,
  ): Promise<TaskResponseDto[]> {
    return this.tasksService.listTasks(currentUser, workspaceId, projectId, query);
  }

  @Get(':taskId')
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  @ApiNotFoundResponse({ description: 'Task not found.' })
  getTask(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
  ): Promise<TaskResponseDto> {
    return this.tasksService.getTask(currentUser, workspaceId, projectId, taskId);
  }

  @Patch(':taskId')
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task, task status, or sprint not found.' })
  updateTask(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Body() body: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.updateTask(currentUser, workspaceId, projectId, taskId, body);
  }

  @Delete(':taskId')
  @ApiOkResponse({ type: DeleteTaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task not found.' })
  archiveTask(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
  ): Promise<{ success: true }> {
    return this.tasksService.archiveTask(currentUser, workspaceId, projectId, taskId);
  }

  @Post(':taskId/move')
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task or task status not found.' })
  moveTask(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Body() body: MoveTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.moveTask(currentUser, workspaceId, projectId, taskId, body);
  }

  @Post(':taskId/assignees')
  @ApiOkResponse({ type: TaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required or assigned user is not a project member.' })
  @ApiConflictResponse({ description: 'User is already assigned to task.' })
  addAssignee(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Body() body: AssignTaskDto,
  ): Promise<TaskResponseDto> {
    return this.tasksService.addAssignee(currentUser, workspaceId, projectId, taskId, body);
  }

  @Delete(':taskId/assignees/:userId')
  @ApiOkResponse({ type: DeleteTaskResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task not found.' })
  removeAssignee(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('taskId') taskId: string,
    @Param('userId') userId: string,
  ): Promise<{ success: true }> {
    return this.tasksService.removeAssignee(currentUser, workspaceId, projectId, taskId, userId);
  }
}
