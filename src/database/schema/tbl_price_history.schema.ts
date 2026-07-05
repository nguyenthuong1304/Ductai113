import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME } from 'src/constants';

@Schema()
export class tbl_price_history extends Document<any> {

  @Prop({ required: true, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.PRODUCT })
  product_id;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.PRICE_LIST_DETAIL })
  price_detail_id;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.CHANGE_REQUEST })
  change_request_id;

  @Prop({ default: '' })
  price_type: string;

  @Prop({ default: 'kg' })
  unit: string;

  @Prop({ default: 0 })
  min_quantity: number;

  @Prop({ default: 0 })
  old_price: number;

  @Prop({ default: 0 })
  new_price: number;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.USERS })
  changed_by;

  @Prop({ default: 'user' })
  changed_by_type: string;

  @Prop({ default: '' })
  reason: string;

  @Prop({ default: 0 })
  changed_at: number;

  @Prop({ default: false })
  rolled_back: boolean;
}

export const PriceHistorySchema = SchemaFactory.createForClass(tbl_price_history);

PriceHistorySchema.index({ product_id: 1, changed_at: -1 });
PriceHistorySchema.index({ change_request_id: 1 });
