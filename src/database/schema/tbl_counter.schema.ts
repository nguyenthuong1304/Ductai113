import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_counter extends Document<any> {
    
  @Prop({ default: '', required: true })
  name: string;

  @Prop({ default: 10000, required: true })
  count: number;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;

}

export const CounterSchema = SchemaFactory.createForClass(tbl_counter);