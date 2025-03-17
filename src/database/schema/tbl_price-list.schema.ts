import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_price_list extends Document<any> {

  @Prop({ default: '' })
  name: string;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  partner_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.PRODUCT})
  product_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  category_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  classify_id;

  @Prop({ required:true,default: 0 })
  price: number;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.USERS})
  created_by;

  @Prop({ default: '' })
  note: string;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: 0 })
  last_updated_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;
}

export const PriceListSchema = SchemaFactory.createForClass(tbl_price_list);

PriceListSchema.index({name:1});
PriceListSchema.index({created_at:-1});