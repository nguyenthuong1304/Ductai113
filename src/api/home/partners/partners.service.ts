import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_partner } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class PartnersService extends BaseService<tbl_partner> {
    constructor(
      @InjectModel(DATABASE_NAME.PARTNER)
      private readonly _model: Model<tbl_partner>,
    ) {
      super(_model);
    }
  }

