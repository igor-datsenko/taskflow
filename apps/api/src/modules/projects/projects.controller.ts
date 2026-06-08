import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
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
import { CreateProjectDto } from './dto/create-project.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateProjectMemberDto } from './dto/create-project-member.dto';
import {
  DeleteProjectResponseDto,
  ProjectDetailDto,
  ProjectListItemDto,
  ProjectMemberDto,
  ProjectResponseDto,
} from './dto/project-response.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateProjectDto } from './dto/update-project.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateProjectMemberDto } from './dto/update-project-member.dto';
// ProjectsService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ProjectsService } from './projects.service';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@Controller('workspaces/:workspaceId/projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Post()
  @ApiTags('Projects')
  @ApiCreatedResponse({ type: ProjectResponseDto })
  @ApiForbiddenResponse({ description: 'Workspace membership required or viewer cannot create.' })
  @ApiConflictResponse({ description: 'Project key already exists in workspace.' })
  createProject(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateProjectDto,
  ): Promise<ProjectResponseDto> {
    return this.projectsService.createProject(currentUser, workspaceId, body);
  }

  @Get()
  @ApiTags('Projects')
  @ApiOkResponse({ type: ProjectListItemDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Workspace membership required.' })
  listProjects(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
  ): Promise<ProjectListItemDto[]> {
    return this.projectsService.listProjects(currentUser, workspaceId);
  }

  @Get(':projectId')
  @ApiTags('Projects')
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  getProject(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<ProjectDetailDto> {
    return this.projectsService.getProject(currentUser, workspaceId, projectId);
  }

  @Patch(':projectId')
  @ApiTags('Projects')
  @ApiOkResponse({ type: ProjectDetailDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  updateProject(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() body: UpdateProjectDto,
  ): Promise<ProjectDetailDto> {
    return this.projectsService.updateProject(currentUser, workspaceId, projectId, body);
  }

  @Delete(':projectId')
  @ApiTags('Projects')
  @ApiOkResponse({ type: DeleteProjectResponseDto })
  @ApiForbiddenResponse({ description: 'Project owner role required.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  archiveProject(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<{ success: true }> {
    return this.projectsService.archiveProject(currentUser, workspaceId, projectId);
  }

  @Get(':projectId/members')
  @ApiTags('Project Members')
  @ApiOkResponse({ type: ProjectMemberDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  @ApiNotFoundResponse({ description: 'Project not found.' })
  listMembers(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<ProjectMemberDto[]> {
    return this.projectsService.listMembers(currentUser, workspaceId, projectId);
  }

  @Post(':projectId/members')
  @ApiTags('Project Members')
  @ApiBody({ type: CreateProjectMemberDto })
  @ApiCreatedResponse({ type: ProjectMemberDto })
  @ApiForbiddenResponse({ description: 'Project editor role required or user is not a workspace member.' })
  @ApiConflictResponse({ description: 'User is already a project member.' })
  addMember(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() body: CreateProjectMemberDto,
  ): Promise<ProjectMemberDto> {
    return this.projectsService.addMember(currentUser, workspaceId, projectId, body);
  }

  @Patch(':projectId/members/:memberId')
  @ApiTags('Project Members')
  @ApiOkResponse({ type: ProjectMemberDto })
  @ApiForbiddenResponse({ description: 'Project owner role required or last owner cannot be downgraded.' })
  @ApiNotFoundResponse({ description: 'Project member not found.' })
  updateMember(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('memberId') memberId: string,
    @Body() body: UpdateProjectMemberDto,
  ): Promise<ProjectMemberDto> {
    return this.projectsService.updateMember(currentUser, workspaceId, projectId, memberId, body);
  }

  @Delete(':projectId/members/:memberId')
  @ApiTags('Project Members')
  @ApiOkResponse({ type: DeleteProjectResponseDto })
  @ApiForbiddenResponse({ description: 'Project owner role required or last owner cannot be removed.' })
  @ApiNotFoundResponse({ description: 'Project member not found.' })
  removeMember(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('memberId') memberId: string,
  ): Promise<{ success: true }> {
    return this.projectsService.removeMember(currentUser, workspaceId, projectId, memberId);
  }
}
