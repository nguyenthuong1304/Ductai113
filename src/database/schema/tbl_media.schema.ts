import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_media extends Document<any> {

  @Prop({ default: '' })
  url: string;

  @Prop({ default: '' })
  file_name: string;

  @Prop({ default: '' })
  alt_text: string;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.PRODUCT })
  product_id;

  @Prop({ default: false })
  is_primary: boolean;

  @Prop({ default: 0 })
  sort_order: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: 0 })
  updated_at: number;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.USERS })
  created_by;
}

export const MediaSchema = SchemaFactory.createForClass(tbl_media);

MediaSchema.index({ product_id: 1, status: 1, sort_order: 1 });
MediaSchema.index({ file_name: 'text', alt_text: 'text' });
