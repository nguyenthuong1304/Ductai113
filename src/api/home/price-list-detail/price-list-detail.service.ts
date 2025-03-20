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
    async updateMultipleClassifyPrices(productId: string, updates: { id: string, price: number }[]) {
      const result = await this._model.findOneAndUpdate(
        { _id: productId },
        {
          $set: {
            classify_ids: {
              $map: {
                input: "$classify_ids",
                as: "classify",
                in: {
                  $mergeObjects: [
                    "$$classify",
                    {
                      price: {
                        $cond: {
                          if: { $in: ["$$classify.id", updates.map(u => u.id)] },
                          then: {
                            $arrayElemAt: [
                              updates.map(u => ({ id: u.id, price: u.price })),
                              {
                                $indexOfArray: [updates.map(u => u.id), "$$classify.id"]
                              }
                            ]
                          },
                          else: "$$classify.price"
                        }
                      }
                    }
                  ]
                }
              }
            }
          }
        },
        { new: true }
      );
      if (!result) {
        throw new Error('Product ID không hợp lệ hoặc classify_ids không tồn tại.');
      }
      return result;
    }
    async updateMultipleProducts(price_list_id:string,products: {product_id: string, classify: { _id: string, price: number }[]}[]) {
      // Tạo danh sách promise update
      const updatePromises = products.map(product =>
        Promise.all(
          product.classify.map(item =>
            this._model.findOneAndUpdate(
              { price_list_id,product_id: product.product_id, "classify_ids.id": item._id },
              { $set: { "classify_ids.$.price": item.price } },
              { new: true }
            )
          )
        )
      );
    
      // Chạy tất cả update song song
      const results = await Promise.all(updatePromises);
    
      return results;
    }
  }

