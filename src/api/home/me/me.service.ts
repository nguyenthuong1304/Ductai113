import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_user } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class MeService extends BaseService<tbl_user> {
    constructor(
      @InjectModel(DATABASE_NAME.USERS)
      private readonly _model: Model<tbl_user>,
    ) {
      super(_model);
    }
  }
