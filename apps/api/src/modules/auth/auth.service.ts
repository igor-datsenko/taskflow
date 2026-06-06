import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
// ConfigService and JwtService are resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { ConfigService } from '@nestjs/config';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { JwtService } from '@nestjs/jwt';
import type { JwtSignOptions } from '@nestjs/jwt';
// UsersService is resolved through Nest constructor metadata.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { UsersService } from '../users/users.service';
import { hashPassword, verifyPassword } from './utils/password.util';
import type { AuthResponse, AuthTokens, UserProfile } from './types/auth-response.type';
import type { AccessTokenPayload, RefreshTokenPayload } from './types/jwt-payload.type';
import type { RegisterDto } from './dto/register.dto';
import type { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(input: RegisterDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(input.email);
    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.usersService.createUser({
      email,
      password: passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
    });
    const profile = this.usersService.toProfile(user);

    return {
      user: profile,
      tokens: await this.issueTokens(profile),
    };
  }

  async login(input: LoginDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(input.email);
    const user = await this.usersService.findByEmail(email);

    if (!user || !(await verifyPassword(input.password, user.password))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const profile = this.usersService.toProfile(user);

    return {
      user: profile,
      tokens: await this.issueTokens(profile),
    };
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: RefreshTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.issueTokens(this.usersService.toProfile(user));
  }

  logout(): { success: true } {
    return { success: true };
  }

  getCurrentUserProfile(userId: string): Promise<UserProfile> {
    return this.usersService.getProfileById(userId);
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async issueTokens(user: UserProfile): Promise<AuthTokens> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      type: 'refresh',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, this.getAccessTokenOptions()),
      this.jwtService.signAsync(refreshPayload, this.getRefreshTokenOptions()),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  private getAccessTokenOptions(): JwtSignOptions {
    return {
      secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn:
        this.configService.getOrThrow<JwtSignOptions['expiresIn']>('JWT_ACCESS_EXPIRES_IN'),
    };
  }

  private getRefreshTokenOptions(): JwtSignOptions {
    return {
      secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn:
        this.configService.getOrThrow<JwtSignOptions['expiresIn']>('JWT_REFRESH_EXPIRES_IN'),
    };
  }
}
