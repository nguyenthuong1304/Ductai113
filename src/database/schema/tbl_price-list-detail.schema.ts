import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_price_list_detail extends Document<any> {

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.PRICE_LIST})
  price_list_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.PRODUCT})
  product_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  category_id;

  @Prop([
    {
      id: { type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.CATEGORY, required: true },
      price: { type: Number, required: true },
    },
  ])
  classify_ids;

}

export const PriceListDetailSchema = SchemaFactory.createForClass(tbl_price_list_detail);

PriceListDetailSchema.index({name:1});
PriceListDetailSchema.index({created_at:-1});