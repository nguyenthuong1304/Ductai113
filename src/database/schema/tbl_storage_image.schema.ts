import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_storage_image extends Document<any> {
    
  @Prop({ default: '', required: true })
  name: string;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;

}

export const StorageImageSchema = SchemaFactory.createForClass(tbl_storage_image);

StorageImageSchema.index({name:"text",status:1});
StorageImageSchema.index({status:1,created_at:-1});