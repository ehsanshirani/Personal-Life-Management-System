import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { SignedInRequest } from '../shared/owner.js';
import { AuthService } from './auth.service.js';
import { IS_PUBLIC } from './public.js';
import { readToken } from './request-token.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<SignedInRequest>();
    const sent = readToken(request);
    const session = sent && (await this.auth.findSession(sent.token));
    if (!session) throw new UnauthorizedException();
    if (sent.from === 'cookie' && isFromAnotherSite(request)) {
      throw new ForbiddenException();
    }
    request.userId = session.userId;
    request.sessionHash = session.tokenHash;
    return true;
  }
}

/**
 * Browsers add the cookie by themselves, also for a change that another page
 * asks for. SameSite does not stop a page on another port of this computer.
 */
function isFromAnotherSite(request: Request): boolean {
  if (request.method === 'GET' || request.method === 'HEAD') return false;
  const site = request.headers['sec-fetch-site'];
  return site !== undefined && site !== 'same-origin' && site !== 'none';
}
