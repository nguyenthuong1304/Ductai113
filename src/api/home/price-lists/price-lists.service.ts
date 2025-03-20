import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_price_list } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class PriceListsService extends BaseService<tbl_price_list> {
    constructor(
      @InjectModel(DATABASE_NAME.PRICE_LIST)
      private readonly _model: Model<tbl_price_list>,
    ) {
      super(_model);
    }
    
  }

