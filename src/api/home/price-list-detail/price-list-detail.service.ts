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
        const updatePromises = data.flatMap((category) =>
          category.products.flatMap((product) =>
            product.classify_ids.map((classify) =>
              this._model.updateOne(
                { price_list_id,product_id: product.product_id, 'classify_ids.id': classify.id }, // Điều kiện: tìm sản phẩm có classify_id trùng
                { $set: { 'classify_ids.$.price': classify.price } } // Cập nhật price của classify_id
              ).exec()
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

