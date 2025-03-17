import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { to } from 'await-to-js';
import { ROLE } from 'src/constants/role';
import { CHECK_POLICIES_KEY, PolicyHandler } from './checkPolicies.decorator';
import { UsersService } from 'src/api/home/users/users.service';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly userManagerService: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const policyHandlers: any = this.reflector.get<PolicyHandler[]>(CHECK_POLICIES_KEY, context.getHandler(),) || [[], {}];
      const req = context.switchToHttp().getRequest();

      const { module_type } = policyHandlers[0];

      let user = await this.userManagerService.getById(req.userId);

      if(user.group == ROLE.ADMIN){
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }
}
