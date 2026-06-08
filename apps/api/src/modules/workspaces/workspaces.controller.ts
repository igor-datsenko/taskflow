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
// WorkspacesService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { WorkspacesService } from './workspaces.service';
// DTO classes are used as runtime validation and Swagger metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { AcceptWorkspaceInvitationDto } from './dto/accept-workspace-invitation.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateWorkspaceInvitationDto } from './dto/create-workspace-invitation.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { CreateWorkspaceDto } from './dto/create-workspace.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateWorkspaceMemberDto } from './dto/update-workspace-member.dto';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UpdateWorkspaceDto } from './dto/update-workspace.dto';
import {
  DeleteWorkspaceResponseDto,
  WorkspaceDetailDto,
  WorkspaceInvitationDto,
  WorkspaceListItemDto,
  WorkspaceMemberDto,
} from './dto/workspace-response.dto';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Post()
  @ApiTags('Workspaces')
  @ApiCreatedResponse({ type: WorkspaceDetailDto })
  @ApiConflictResponse({ description: 'Workspace slug already exists.' })
  createWorkspace(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Body() body: CreateWorkspaceDto,
  ): Promise<WorkspaceDetailDto> {
    return this.workspacesService.createWorkspace(currentUser, body);
  }

  @Get()
  @ApiTags('Workspaces')
  @ApiOkResponse({ type: WorkspaceListItemDto, isArray: true })
  listMyWorkspaces(@CurrentUserDecorator() currentUser: CurrentUser): Promise<WorkspaceListItemDto[]> {
    return this.workspacesService.listMyWorkspaces(currentUser);
  }

  @Post('invitations/accept')
  @ApiTags('Workspace Invitations')
  @ApiBody({ type: AcceptWorkspaceInvitationDto })
  @ApiOkResponse({ type: WorkspaceInvitationDto })
  @ApiForbiddenResponse({ description: 'Invitation email does not match current user.' })
  @ApiNotFoundResponse({ description: 'Invitation not found.' })
  @ApiConflictResponse({ description: 'User is already a workspace member.' })
  acceptInvitation(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Body() body: AcceptWorkspaceInvitationDto,
  ): Promise<WorkspaceInvitationDto> {
    return this.workspacesService.acceptInvitation(currentUser, body);
  }

  @Get(':workspaceId')
  @ApiTags('Workspaces')
  @ApiOkResponse({ type: WorkspaceDetailDto })
  @ApiForbiddenResponse({ description: 'Workspace membership required.' })
  @ApiNotFoundResponse({ description: 'Workspace not found.' })
  getWorkspace(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
  ): Promise<WorkspaceDetailDto> {
    return this.workspacesService.getWorkspace(currentUser, workspaceId);
  }

  @Patch(':workspaceId')
  @ApiTags('Workspaces')
  @ApiOkResponse({ type: WorkspaceDetailDto })
  @ApiForbiddenResponse({ description: 'Workspace admin role required.' })
  @ApiNotFoundResponse({ description: 'Workspace not found.' })
  @ApiConflictResponse({ description: 'Workspace slug already exists.' })
  updateWorkspace(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Body() body: UpdateWorkspaceDto,
  ): Promise<WorkspaceDetailDto> {
    return this.workspacesService.updateWorkspace(currentUser, workspaceId, body);
  }

  @Delete(':workspaceId')
  @ApiTags('Workspaces')
  @ApiOkResponse({ type: DeleteWorkspaceResponseDto })
  @ApiConflictResponse({ description: 'Workspace has active projects.' })
  @ApiForbiddenResponse({ description: 'Workspace owner role required.' })
  @ApiNotFoundResponse({ description: 'Workspace not found.' })
  deleteWorkspace(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
  ): Promise<{ success: true }> {
    return this.workspacesService.deleteWorkspace(currentUser, workspaceId);
  }

  @Get(':workspaceId/members')
  @ApiTags('Workspace Members')
  @ApiOkResponse({ type: WorkspaceMemberDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Workspace membership required.' })
  @ApiNotFoundResponse({ description: 'Workspace not found.' })
  listMembers(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
  ): Promise<WorkspaceMemberDto[]> {
    return this.workspacesService.listMembers(currentUser, workspaceId);
  }

  @Patch(':workspaceId/members/:memberId')
  @ApiTags('Workspace Members')
  @ApiOkResponse({ type: WorkspaceMemberDto })
  @ApiForbiddenResponse({ description: 'Workspace admin role required.' })
  @ApiNotFoundResponse({ description: 'Workspace member not found.' })
  updateMember(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
    @Body() body: UpdateWorkspaceMemberDto,
  ): Promise<WorkspaceMemberDto> {
    return this.workspacesService.updateMember(currentUser, workspaceId, memberId, body);
  }

  @Delete(':workspaceId/members/:memberId')
  @ApiTags('Workspace Members')
  @ApiOkResponse({ type: DeleteWorkspaceResponseDto })
  @ApiForbiddenResponse({ description: 'Workspace admin role required.' })
  @ApiNotFoundResponse({ description: 'Workspace member not found.' })
  removeMember(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('memberId') memberId: string,
  ): Promise<{ success: true }> {
    return this.workspacesService.removeMember(currentUser, workspaceId, memberId);
  }

  @Post(':workspaceId/invitations')
  @ApiTags('Workspace Invitations')
  @ApiCreatedResponse({ type: WorkspaceInvitationDto })
  @ApiForbiddenResponse({ description: 'Workspace admin role required.' })
  @ApiConflictResponse({ description: 'Active invitation already exists.' })
  createInvitation(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Body() body: CreateWorkspaceInvitationDto,
  ): Promise<WorkspaceInvitationDto> {
    return this.workspacesService.createInvitation(currentUser, workspaceId, body);
  }

  @Get(':workspaceId/invitations')
  @ApiTags('Workspace Invitations')
  @ApiOkResponse({ type: WorkspaceInvitationDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Workspace admin role required.' })
  listInvitations(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
  ): Promise<WorkspaceInvitationDto[]> {
    return this.workspacesService.listInvitations(currentUser, workspaceId);
  }
}
