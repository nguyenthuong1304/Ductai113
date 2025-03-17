import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_category } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class CategoryService extends BaseService<tbl_category> {
    constructor(
      @InjectModel(DATABASE_NAME.CATEGORY)
      private readonly _model: Model<tbl_category>,
    ) {
      super(_model);
    }
  }
