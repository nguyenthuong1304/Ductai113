import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_storage_image_detail extends Document<any> {
  
  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.STORAGE_IMAGE})
  storage_image_id;

  @Prop({ default: '', required: true })
  name: string;

  @Prop({ default: '', required: true })
  image: string;

  @Prop({ default: 0 })
  created_at: number;

}

export const StorageImageDetailSchema = SchemaFactory.createForClass(tbl_storage_image_detail);

StorageImageDetailSchema.index({name:"text",storage_image_id:1,created_at:-1});
StorageImageDetailSchema.index({storage_image_id:1,created_at:-1});