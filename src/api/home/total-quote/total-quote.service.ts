import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_total_quote } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class TotalQuoteService extends BaseService<tbl_total_quote> {
    constructor(
      @InjectModel(DATABASE_NAME.TOTAL_QUOTE)
      private readonly _model: Model<tbl_total_quote>,
    ) {
      super(_model);
    }
  }
