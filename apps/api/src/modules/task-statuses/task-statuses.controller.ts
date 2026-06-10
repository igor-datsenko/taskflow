import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBadRequestResponse, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUserDecorator } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { CreateTaskStatusDto } from './dto/create-task-status.dto';
import type { ReorderTaskStatusesDto } from './dto/reorder-task-statuses.dto';
import { DeleteTaskStatusResponseDto, TaskStatusResponseDto } from './dto/task-status-response.dto';
import type { UpdateTaskStatusDto } from './dto/update-task-status.dto';
// TaskStatusesService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { TaskStatusesService } from './task-statuses.service';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@ApiTags('Task Statuses')
@Controller('workspaces/:workspaceId/projects/:projectId/statuses')
export class TaskStatusesController {
  constructor(private readonly taskStatusesService: TaskStatusesService) {}

  @Post()
  @ApiCreatedResponse({ type: TaskStatusResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  createStatus(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Body() body: CreateTaskStatusDto): Promise<TaskStatusResponseDto> {
    return this.taskStatusesService.createStatus(currentUser, workspaceId, projectId, body);
  }

  @Get()
  @ApiOkResponse({ type: TaskStatusResponseDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  listStatuses(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string): Promise<TaskStatusResponseDto[]> {
    return this.taskStatusesService.listStatuses(currentUser, workspaceId, projectId);
  }

  @Patch(':statusId')
  @ApiOkResponse({ type: TaskStatusResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task status not found.' })
  @ApiConflictResponse({ description: 'Last final status cannot be unset.' })
  updateStatus(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('statusId') statusId: string, @Body() body: UpdateTaskStatusDto): Promise<TaskStatusResponseDto> {
    return this.taskStatusesService.updateStatus(currentUser, workspaceId, projectId, statusId, body);
  }

  @Delete(':statusId')
  @ApiOkResponse({ type: DeleteTaskStatusResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Task status not found.' })
  @ApiConflictResponse({ description: 'Default or last final status cannot be deleted.' })
  deleteStatus(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('statusId') statusId: string): Promise<{ success: true }> {
    return this.taskStatusesService.deleteStatus(currentUser, workspaceId, projectId, statusId);
  }

  @Post('reorder')
  @ApiOkResponse({ type: TaskStatusResponseDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiBadRequestResponse({ description: 'Reorder list must include every project status exactly once.' })
  reorderStatuses(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Body() body: ReorderTaskStatusesDto): Promise<TaskStatusResponseDto[]> {
    return this.taskStatusesService.reorderStatuses(currentUser, workspaceId, projectId, body);
  }
}
