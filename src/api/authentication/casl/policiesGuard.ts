import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { to } from 'await-to-js';
import { ROLE } from 'src/constants/role';
import { CHECK_POLICIES_KEY, PolicyHandler } from './checkPolicies.decorator';
import { UsersService } from 'src/api/home/users/users.service';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const policyHandlers: any = this.reflector.get<PolicyHandler[]>(CHECK_POLICIES_KEY, context.getHandler(),) || [[], {}];
      const req = context.switchToHttp().getRequest();
      let {roles} = policyHandlers[0];
      if(roles?.includes(req.group)){
        return true;
      }
      throw new ForbiddenException('Bạn không có quyền thực hiện hành động này!');
    } catch (error) {
      throw new ForbiddenException('Bạn không có quyền thực hiện hành động này!');
    }
  }
}
