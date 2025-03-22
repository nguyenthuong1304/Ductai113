import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_product extends Document<any> {
    
  @Prop({ default: '', maxlength:50, required: true })
  name: string;

  @Prop({ default: '', required: true })
  image: string;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  category_id;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;
}

export const ProductSchema = SchemaFactory.createForClass(tbl_product);

ProductSchema.index({name:"text",category_id:1,status:1});
ProductSchema.index({category_id:1,status:1});