import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../config/env.js';
import { signInSchema, type SignIn } from './auth.schemas.js';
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
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const { token, expiresAt } = await this.auth.signIn(input);
    response.cookie(SESSION_COOKIE, token, {
      ...this.cookie,
      expires: expiresAt,
    });
  }

  /** For the mobile app, which keeps the token in the secure storage of the device. */
  @Post('token')
  @Public()
  createToken(@Body({ schema: signInSchema }) input: SignIn): Promise<Session> {
    return this.auth.signIn(input);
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
}
