import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import { UserRole } from '@prisma/client';
import { describe, expect, it, jest } from '@jest/globals';
import { AuthService } from './auth.service';
import { hashPassword } from './utils/password.util';
import type { UsersService } from '../users/users.service';

type MockUsersService = Pick<
  UsersService,
  'findByEmail' | 'findById' | 'createUser' | 'toProfile' | 'getProfileById'
>;

const createdAt = new Date('2026-06-05T20:45:00.000Z');

function createUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-id',
    email: 'user@example.com',
    password: 'hashed-password',
    firstName: 'John',
    lastName: 'Doe',
    role: UserRole.MEMBER,
    createdAt,
    updatedAt: createdAt,
    ...overrides,
  };
}

function createUsersServiceMock(): jest.Mocked<MockUsersService> {
  return {
    findByEmail: jest.fn(),
    findById: jest.fn(),
    createUser: jest.fn(),
    getProfileById: jest.fn(),
    toProfile: jest.fn((user: User) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      createdAt: user.createdAt,
    })),
  };
}

function createJwtServiceMock() {
  const tokens = ['access-token', 'refresh-token'];

  return {
    signAsync: jest.fn(async () => tokens.shift() ?? 'token'),
    verifyAsync: jest.fn(async () => ({})),
  };
}

function createConfigService(): ConfigService {
  return new ConfigService({
    JWT_ACCESS_SECRET: 'access-secret',
    JWT_REFRESH_SECRET: 'refresh-secret',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
  });
}

describe('AuthService', () => {
  it('registers a new user and returns profile with tokens', async () => {
    const usersService = createUsersServiceMock();
    const jwtService = createJwtServiceMock();
    const authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      createConfigService(),
    );
    const user = createUser();

    usersService.findByEmail.mockResolvedValue(null);
    usersService.createUser.mockResolvedValue(user);

    const result = await authService.register({
      email: 'USER@Example.com',
      password: 'StrongPassword123!',
      firstName: 'John',
      lastName: 'Doe',
    });

    expect(usersService.findByEmail).toHaveBeenCalledWith('user@example.com');
    expect(usersService.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
      }),
    );
    expect(result.user).toEqual({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      createdAt: user.createdAt,
    });
    expect(result.tokens).toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });
  });

  it('rejects registration when email already exists', async () => {
    const usersService = createUsersServiceMock();
    const jwtService = createJwtServiceMock();
    const authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      createConfigService(),
    );

    usersService.findByEmail.mockResolvedValue(createUser());

    await expect(
      authService.register({
        email: 'user@example.com',
        password: 'StrongPassword123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects login with invalid credentials', async () => {
    const usersService = createUsersServiceMock();
    const jwtService = createJwtServiceMock();
    const authService = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      createConfigService(),
    );
    const passwordHash = await hashPassword('StrongPassword123!');

    usersService.findByEmail.mockResolvedValue(createUser({ password: passwordHash }));

    await expect(
      authService.login({
        email: 'user@example.com',
        password: 'WrongPassword123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
