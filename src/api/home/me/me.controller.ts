import { Controller, Get, Put, Req, Res } from '@nestjs/common';
import {Response} from 'express';
import { Types } from 'mongoose';
import { DATABASE_NAME, CONST } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { MeService } from './me.service';

const properties = [
    'fullname',
    'phone',
];
@Controller('home/v1/me')
export class MeController {
    constructor(
        private readonly meService:MeService,
        private readonly validateInputService:ValidateInputService
){}

@Get()
async getMe(@Req() req: IRequest, @Res() res: Response) {
    try {

      let filter = [
        {
          $match:{
            _id: new Types.ObjectId(req.userId),
          }
        },
        {
          $project:{
            _id: 1,
            status: 1,
            created_at:1,
            phone: 1,
            fullname: 1,
            username: 1,
            group:1
        }
          }
      ]

      let data = await this.meService.getOneFilters(filter);

      return Api_Respone(res, 200,data, CONST.MESSAGE.SUCCESS);

    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
    }
}
@Put()
async updateMe(@Req() req: IRequest, @Res() res: Response) {
    try {
      
      let entity = this.validateInputService.buildObjectUpdate(req.body, properties, []);

      let me = await this.meService.update(req.userId, entity);

      me.password = "";
      me.token_verify = "";

      return Api_Respone(res, 200,me, CONST.MESSAGE.SUCCESS);

    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
    }
  }
}
