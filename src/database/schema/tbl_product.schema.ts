import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_product extends Document<any> {

  @Prop({ default: '', maxlength:100 })
  sku: string;
    
  @Prop({ default: '', maxlength:50, required: true })
  name: string;

  @Prop({ default: '', required: true })
  image: string;

  @Prop({ default: [] })
  images: any[];

  @Prop({ default: [] })
  aliases: any[];

  @Prop({ default: '' })
  size: string;

  @Prop({ default: '' })
  net: string;

  @Prop({ default: 'kg' })
  unit: string;

  @Prop({ default: '' })
  box_weight: string;

  @Prop({ default: '' })
  origin: string;

  @Prop({ default: '' })
  description_internal: string;

  @Prop({ default: '' })
  sales_note: string;

  @Prop({ default: 0 })
  current_price: number;

  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.CATEGORY})
  category_id;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: 0 })
  updated_at: number;

  @Prop({ default: null,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.USERS})
  created_by;

  @Prop({ default: null,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.USERS})
  updated_by;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;
}

export const ProductSchema = SchemaFactory.createForClass(tbl_product);

ProductSchema.index({name:"text",sku:"text",size:"text",net:"text",sales_note:"text",description_internal:"text",category_id:1,status:1});
ProductSchema.index({category_id:1,status:1});
ProductSchema.index({sku:1},{unique:false,sparse:true});
