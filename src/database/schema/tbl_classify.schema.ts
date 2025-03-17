import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_classify extends Document<any> {
    
  @Prop({ default: '', maxlength:50, required: true })
  name: string;
  
  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.PRODUCT})
  product_id;

  @Prop({ required:true,default: 0 })
  order_number: number;

  @Prop({ required:true,default: 0 })
  price: number;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;
}

export const ClassifySchema = SchemaFactory.createForClass(tbl_classify);

ClassifySchema.index({name:"text"});
ClassifySchema.index({created_at:-1});