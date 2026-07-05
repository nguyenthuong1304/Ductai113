import { Controller, Post, Req, Res } from '@nestjs/common';
import { Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { CONST, ENUM_STATUS, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { Api_Respone } from 'src/utils/api_response';
import { AuthenticationService } from '../authentication/authentication.service';

const ALL_AI_SCOPES = [
  'product:read',
  'product:create',
  'product:update',
  'product:delete',
  'price:read',
  'price:update',
  'media:read',
  'media:upload',
  'media:update',
  'category:read',
  'category:update',
  'audit:read',
  'rollback:create',
];

const READ_ONLY_SCOPES = [
  'product:read',
  'price:read',
  'media:read',
  'category:read',
  'audit:read',
];

@Controller('auth')
export class ApiTokenController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  @Post('token')
  async createToken(@Req() req: IRequest, @Res() res: Response) {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return Api_Respone(res, 400, {}, 'Thiếu username hoặc password');
      }

      const user = await this.authenticationService.validateUser(username, password);
      if (user.status !== ENUM_STATUS.ACTIVE) {
        return Api_Respone(res, 400, {}, 'Tài khoản đã bị khóa');
      }

      const requestedScopes = Array.isArray(req.body.scopes) ? req.body.scopes : null;
      const baseScopes = user.group === ROLE.SUPER_ADMIN ? ALL_AI_SCOPES : READ_ONLY_SCOPES;
      const scopes = requestedScopes
        ? requestedScopes.filter((scope) => baseScopes.includes(scope))
        : baseScopes;

      const expiresInSeconds = Number(req.body.expires_in_seconds || 30 * 24 * 60 * 60);
      const payload = {
        id: user._id,
        group: user.group,
        actor_type: 'AI',
        actor_name: req.body.actor_name || 'AI',
        scopes,
        exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
      };
      const token = jwt.sign(payload, process.env.JWT_SECRET);

      return Api_Respone(res, 200, {
        token_type: 'Bearer',
        access_token: token,
        expires_in_seconds: expiresInSeconds,
        scopes,
      }, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 400, {}, 'Tên đăng nhập hoặc mật khẩu không chính xác');
    }
  }
}
