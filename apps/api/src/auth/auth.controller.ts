import {
  Body,
  Controller,
  HttpCode,
  Ip,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../config/env.js';
import { OwnerId } from '../shared/owner.js';
import {
  changePasswordSchema,
  signInSchema,
  type ChangePassword,
  type SignIn,
} from './auth.schemas.js';
import { AuthService, type Session } from './auth.service.js';
import { Public } from './public.js';
import { readToken, SESSION_COOKIE } from './request-token.js';

@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<Env, true>,
  ) {
    this.cookie = {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.get('COOKIE_SECURE', { infer: true }),
      path: '/',
    };
  }

  /** For browsers. The token is only in the cookie, where no script can read it. */
  @Post('login')
  @Public()
  @HttpCode(204)
  async login(
    @Body({ schema: signInSchema }) input: SignIn,
    @Ip() address: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const { token, expiresAt } = await this.auth.signIn(input, address);
    response.cookie(SESSION_COOKIE, token, {
      ...this.cookie,
      expires: expiresAt,
    });
  }

  /** For the mobile app, which keeps the token in the secure storage of the device. */
  @Post('token')
  @Public()
  createToken(
    @Body({ schema: signInSchema }) input: SignIn,
    @Ip() address: string,
  ): Promise<Session> {
    return this.auth.signIn(input, address);
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const session = readToken(request);
    if (session) await this.auth.signOut(session.token);
    response.clearCookie(SESSION_COOKIE, this.cookie);
  }

  @Put('password')
  @HttpCode(204)
  async changePassword(
    @OwnerId() userId: string,
    @Body({ schema: changePasswordSchema }) input: ChangePassword,
    @Ip() address: string,
    @Req() request: Request,
  ): Promise<void> {
    const { token } = readToken(request)!;
    await this.auth.changePassword(userId, token, input, address);
  }
}
