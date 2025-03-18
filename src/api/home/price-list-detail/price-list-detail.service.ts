import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_price_list_detail } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class PriceListDetailService extends BaseService<tbl_price_list_detail> {
    constructor(
      @InjectModel(DATABASE_NAME.PRICE_LIST_DETAIL)
      private readonly _model: Model<tbl_price_list_detail>,
    ) {
      super(_model);
    }
  }

