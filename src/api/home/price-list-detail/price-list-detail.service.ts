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
    async updateProducts(price_list_id:string,data: any[]) {
      try {
        const updatePromises = data.flatMap(({ products }) =>
          products.flatMap(({ product_id, classify_ids }) =>
            classify_ids.map(({ id, price }) =>
              this._model
                .updateOne(
                  { price_list_id, product_id, 'classify_ids.id': id },
                  { $set: { 'classify_ids.$.price': price } },
                  { upsert: false }
                )
                .then(({ matchedCount }) =>
                  matchedCount === 0
                    ? this._model.updateOne(
                        { price_list_id, product_id },
                        { $push: { classify_ids: { id, price } } }
                      ).exec()
                    : null
                )
            )
          )
        );
        
        const results = await Promise.all(updatePromises); // Chạy tất cả cập nhật đồng thời
        
        return results;
      } catch (error) {
        throw error;
      }
    }
  }

