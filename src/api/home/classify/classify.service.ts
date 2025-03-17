import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_classify } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class ClassifyService extends BaseService<tbl_classify> {
    constructor(
      @InjectModel(DATABASE_NAME.CLASSIFY)
      private readonly _model: Model<tbl_classify>,
    ) {
      super(_model);
    }
  }
