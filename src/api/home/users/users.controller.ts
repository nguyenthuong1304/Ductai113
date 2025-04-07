import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import to from 'await-to-js';
import { Response } from 'express';
import { CONST, DATABASE_NAME, ENUM_STATUS } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { UsersService } from './users.service';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';
import { ROLE } from 'src/constants/role';
import { Types } from 'mongoose';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { AuthenticationService } from 'src/api/authentication/authentication.service';

const properties = [
  'fullname',
  'username',
  'phone',
  'group',
  'password',
  'confirm_password',
];
@UseGuards(PoliciesGuard)
@Controller('home/v1/users')
export class UsersController {
  constructor(
    private readonly userService: UsersService,
    private readonly authService: AuthenticationService,
    private readonly validateInputService: ValidateInputService
  ) { }

  @Post()
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async create(@Req() req: IRequest, @Res() res: Response) {
    try {

      let error: any, result: any;

      [error, result] = await to(this.validateInputService.validateInput(req.body, properties, []));

      if (error) {
        return Api_Respone(res, 400, {}, error);
      }
      else {
        [error, result] = await to(Promise.all([
          this.validateInputService.validatePassword(req.body.password),
          this.validateInputService.validateUserName(req.body.username),
          this.userService.checkExistUserName(req.body.username),
        ]));
        if (error) {
          return Api_Respone(res, 400, {}, error);
        } else {


          req.body.status = ENUM_STATUS.ACTIVE;
          req.body.password = await bcrypt.hash(req.body.password, 10);
          req.body.token_verify = uuid();

          let user = await this.userService.insert(req.body);
          user.password = "";
          user.token_verify = "";
          return Api_Respone(res, 200, user, CONST.MESSAGE.SUCCESS);
        }
      }
    }
    catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get()
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async getAll(@Req() req: IRequest, @Res() res: Response) {
    try {

      let text = req.query.text ? req.query.text : null;

      let page_index: number = Number(req.query.page_index) ? Number(req.query.page_index) : 1;
      let page_size: number = Number(req.query.page_size) ? Number(req.query.page_size) : 10;

      let filter = [
        {
          $match:
            text ? {
              $text: {
                $search: `\"${text}\"`,
              },
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
            } :
              {
                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
              }
        },
        {
          $sort: {
            created_at: -1,
          }
        },
        {
          $skip: page_size * (page_index - 1)
        },
        {
          $limit: page_size
        },
        {
          $project: {
            _id: 1,
            status: 1,
            created_at: 1,
            phone: 1,
            fullname: 1,
            username: 1,
            group: 1
          }
        },
      ]

      let filter_count = [
        {
          $match:
            text ? {
              $text: {
                $search: `\"${text}\"`,
              },
              status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
            } :
              {
                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
              }
        },
      ];
      let data = await this.userService.getAllItems(filter, filter_count, page_index, page_size);

      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
    }
  }

  @Get(':id')
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async getOne(@Req() req: IRequest, @Res() res: Response) {
    try {

      let filter = [
        {
          $match: {
            _id: new Types.ObjectId(req.params.id)
          }
        },
        {
          $project: {
            _id: 1,
            status: 1,
            created_at: 1,
            phone: 1,
            fullname: 1,
            username: 1,
            group: 1
          }
        },
      ];

      let data = await this.userService.getOneFilters(filter);

      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
  @Put(":id")
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async update(@Req() req: IRequest, @Res() res: Response) {
    try {

      let id = req.params.id;

      let user = await this.userService.getOneById(id);

      if (user) {

        let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, ['confirm_password', 'password', 'username', 'group']);

        let user = await this.userService.update(id, entity);

        user.password = "";
        user.token_verify = "";

        return Api_Respone(res, 200, user, CONST.MESSAGE.SUCCESS);
      } else {
        return Api_Respone(res, 400, {}, "Người dùng không tồn tại");
      }

    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
    }
  }
  @Put("change_password/:id")
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async changePassword(@Req() req: IRequest, @Res() res: Response) {
    try {

      let userId = req.params.id;
      let error: any, result: any;
      [error, result] = await to(this.validateInputService.validateInput(req.body, properties, ['password', 'username', 'fullname', 'phone', 'group']));

      if (error) {

        return Api_Respone(res, 400, {}, error);

      } else {

        let { password, confirm_password } = req.body;

        [error, result] = await to(Promise.all([
          this.authService.checkInputPasswordAndConfirmPassword(password, confirm_password),
          this.validateInputService.validatePassword(password),
          this.validateInputService.validatePassword(confirm_password),
        ]));

        if (error) {

          return Api_Respone(res, 400, {}, error);

        } else {

          await this.authService.changePassword(userId, password);
          return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
        }
      }
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
  @Delete(':id')
  @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
  async remove(@Req() req: IRequest, @Res() res: Response) {
    try {
      let id = req.params.id;

      let user = await this.userService.getOneById(id);

      if (user) {

        if (user._id == req.userId) {
          return Api_Respone(res, 400, {}, "Không thể xóa chính mình");
        }
        let status = user.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;

        await this.userService.update(id, { status });
        return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
      } else {
        return Api_Respone(res, 400, {}, "Nhân viên không tồn tại");
      };
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
}
