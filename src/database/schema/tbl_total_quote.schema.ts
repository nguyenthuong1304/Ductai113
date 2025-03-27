import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME } from 'src/constants';

@Schema()
export class tbl_total_quote extends Document<any> {

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.PRODUCT})
  product_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  category_id;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  classify_id;
  
  @Prop({ required:true,default: 0 })
  price: number;
  
  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: 0 })
  last_updated_at: number;

}

export const TotalQuoteSchema = SchemaFactory.createForClass(tbl_total_quote);

TotalQuoteSchema.index({category_id:1,product_id:1,created_at:-1});
TotalQuoteSchema.index({created_at:-1});