import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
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
// BoardsService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { BoardsService } from './boards.service';
import { BoardResponseDto, DeleteBoardResponseDto } from './dto/board-response.dto';
import type { CreateBoardDto } from './dto/create-board.dto';
import type { UpdateBoardDto } from './dto/update-board.dto';

@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing or invalid access token.' })
@UseGuards(JwtAuthGuard)
@ApiTags('Boards')
@Controller('workspaces/:workspaceId/projects/:projectId/boards')
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Post()
  @ApiCreatedResponse({ type: BoardResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiConflictResponse({ description: 'Board name already exists in project.' })
  createBoard(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Body() body: CreateBoardDto,
  ): Promise<BoardResponseDto> {
    return this.boardsService.createBoard(currentUser, workspaceId, projectId, body);
  }

  @Get()
  @ApiOkResponse({ type: BoardResponseDto, isArray: true })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  listBoards(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
  ): Promise<BoardResponseDto[]> {
    return this.boardsService.listBoards(currentUser, workspaceId, projectId);
  }

  @Get(':boardId')
  @ApiOkResponse({ type: BoardResponseDto })
  @ApiForbiddenResponse({ description: 'Project membership required.' })
  @ApiNotFoundResponse({ description: 'Board not found.' })
  getBoard(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('boardId') boardId: string,
  ): Promise<BoardResponseDto> {
    return this.boardsService.getBoard(currentUser, workspaceId, projectId, boardId);
  }

  @Patch(':boardId')
  @ApiOkResponse({ type: BoardResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Board not found.' })
  @ApiConflictResponse({ description: 'Board name already exists in project.' })
  updateBoard(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('boardId') boardId: string,
    @Body() body: UpdateBoardDto,
  ): Promise<BoardResponseDto> {
    return this.boardsService.updateBoard(currentUser, workspaceId, projectId, boardId, body);
  }

  @Delete(':boardId')
  @ApiOkResponse({ type: DeleteBoardResponseDto })
  @ApiForbiddenResponse({ description: 'Project owner role required.' })
  @ApiNotFoundResponse({ description: 'Board not found.' })
  archiveBoard(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('boardId') boardId: string,
  ): Promise<{ success: true }> {
    return this.boardsService.archiveBoard(currentUser, workspaceId, projectId, boardId);
  }

  @Post(':boardId/set-default')
  @ApiOkResponse({ type: BoardResponseDto })
  @ApiForbiddenResponse({ description: 'Project editor role required.' })
  @ApiNotFoundResponse({ description: 'Board not found.' })
  @ApiConflictResponse({ description: 'Archived board cannot be set as default.' })
  setDefaultBoard(
    @CurrentUserDecorator() currentUser: CurrentUser,
    @Param('workspaceId') workspaceId: string,
    @Param('projectId') projectId: string,
    @Param('boardId') boardId: string,
  ): Promise<BoardResponseDto> {
    return this.boardsService.setDefaultBoard(currentUser, workspaceId, projectId, boardId);
  }
}
