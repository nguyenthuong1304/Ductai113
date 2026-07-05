import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';
import { ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { UsersService } from '../home/users/users.service';
import { REQUIRED_SCOPES_KEY } from './required-scopes.decorator';

@Injectable()
export class ApiAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usersService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<IRequest>();
    const requiredScopes = this.reflector.getAllAndOverride<string[]>(REQUIRED_SCOPES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) || [];

    await this.attachActor(req);

    if (requiredScopes.length === 0 || req.scopes?.includes('*')) {
      return true;
    }

    const hasScope = requiredScopes.every((scope) => req.scopes?.includes(scope));
    if (!hasScope) {
      throw new ForbiddenException('Token không có quyền thực hiện hành động này');
    }

    return true;
  }

  private async attachActor(req: IRequest) {
    const authorization = req.headers.authorization?.toString();

    if (authorization?.startsWith('Bearer ')) {
      const token = authorization.replace('Bearer ', '').trim();
      const decoded: any = jwt.verify(token, process.env.JWT_SECRET);
      req.userId = decoded.id;
      req.group = decoded.group || ROLE.USER;
      req.actorType = decoded.actor_type || 'AI';
      req.actorName = decoded.actor_name || req.actorType;
      req.scopes = decoded.scopes || [];
      return;
    }

    const accessToken = req.cookies?.['x_access_token']?.toString();
    if (!accessToken) {
      throw new UnauthorizedException('Không thể xác thực');
    }

    const decoded: any = jwt.verify(accessToken, process.env.JWT_SECRET);
    const user = await this.usersService.getOneById(decoded.id);
    if (!user) {
      throw new UnauthorizedException('Không thể xác thực');
    }

    req.userId = decoded.id;
    req.group = user.group;
    req.actorType = user.group === ROLE.SUPER_ADMIN ? 'admin' : 'user';
    req.actorName = user.fullname || user.username || req.actorType;
    req.scopes = ['*'];
  }
}
