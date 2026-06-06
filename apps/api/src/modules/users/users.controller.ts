import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUserDecorator } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { CurrentUser } from '../auth/types/current-user.type';
import type { UserProfile } from '../auth/types/auth-response.type';
// DTO class is used as runtime Swagger metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UserProfileDto } from './dto/user-profile.dto';
// UsersService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: UserProfileDto })
  getMe(@CurrentUserDecorator() user: CurrentUser): Promise<UserProfile> {
    return this.usersService.getProfileById(user.id);
  }
}
