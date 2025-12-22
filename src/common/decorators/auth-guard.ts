import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractTokenFromHeader(request);
 
    if (!token) {
      throw new UnauthorizedException('Unauthorized');
    }

    try {
      const payload = jwt.verify(token, 'secret-key');

      // Кладём в request.user, чтобы использовать в @CurrentUser()
      // @ts-ignore
      request.user = payload;

      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractTokenFromHeader(request: Request): string | null {
    const token = request.cookies.token;
    if (!token) return null;

    return token
  }
}
