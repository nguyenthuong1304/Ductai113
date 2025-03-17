import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_product } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class ProductsService extends BaseService<tbl_product> {
    constructor(
      @InjectModel(DATABASE_NAME.PRODUCT)
      private readonly _model: Model<tbl_product>,
    ) {
      super(_model);
    }
  }
