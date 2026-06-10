import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUserDecorator } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { CurrentUser } from '../auth/types/current-user.type';
import { CreateSprintDto } from './dto/create-sprint.dto';
import { DeleteSprintResponseDto, SprintResponseDto } from './dto/sprint-response.dto';
import { UpdateSprintDto } from './dto/update-sprint.dto';
// SprintsService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { SprintsService } from './sprints.service';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@ApiTags('Sprints')
@Controller('workspaces/:workspaceId/projects/:projectId/sprints')
export class SprintsController {
  constructor(private readonly sprintsService: SprintsService) {}

  @Post()
  @ApiBody({ type: CreateSprintDto })
  @ApiCreatedResponse({ type: SprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  createSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Body() body: CreateSprintDto): Promise<SprintResponseDto> {
    return this.sprintsService.createSprint(currentUser, workspaceId, projectId, body);
  }

  @Get()
  @ApiOkResponse({ type: SprintResponseDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  listSprints(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string): Promise<SprintResponseDto[]> {
    return this.sprintsService.listSprints(currentUser, workspaceId, projectId);
  }

  @Get(':sprintId')
  @ApiOkResponse({ type: SprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  @ApiNotFoundResponse({ description: 'Sprint not found.' })
  getSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('sprintId') sprintId: string): Promise<SprintResponseDto> {
    return this.sprintsService.getSprint(currentUser, workspaceId, projectId, sprintId);
  }

  @Patch(':sprintId')
  @ApiBody({ type: UpdateSprintDto })
  @ApiOkResponse({ type: SprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Sprint not found.' })
  @ApiConflictResponse({ description: 'Project already has an active sprint.' })
  updateSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('sprintId') sprintId: string, @Body() body: UpdateSprintDto): Promise<SprintResponseDto> {
    return this.sprintsService.updateSprint(currentUser, workspaceId, projectId, sprintId, body);
  }

  @Delete(':sprintId')
  @ApiOkResponse({ type: DeleteSprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Sprint not found.' })
  cancelSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('sprintId') sprintId: string): Promise<{ success: true }> {
    return this.sprintsService.cancelSprint(currentUser, workspaceId, projectId, sprintId);
  }

  @Post(':sprintId/start')
  @ApiOkResponse({ type: SprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiConflictResponse({ description: 'Project already has an active sprint.' })
  startSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('sprintId') sprintId: string): Promise<SprintResponseDto> {
    return this.sprintsService.startSprint(currentUser, workspaceId, projectId, sprintId);
  }

  @Post(':sprintId/complete')
  @ApiOkResponse({ type: SprintResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Sprint not found.' })
  completeSprint(@CurrentUserDecorator() currentUser: CurrentUser, @Param('workspaceId') workspaceId: string, @Param('projectId') projectId: string, @Param('sprintId') sprintId: string): Promise<SprintResponseDto> {
    return this.sprintsService.completeSprint(currentUser, workspaceId, projectId, sprintId);
  }
}
