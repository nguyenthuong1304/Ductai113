import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_change_request extends Document<any> {

  @Prop({ default: '', required: true })
  type: string;

  @Prop({ default: ENUM_STATUS.DRAFT })
  status: string;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.USERS })
  created_by;

  @Prop({ default: 'AI' })
  created_by_type: string;

  @Prop({ default: '' })
  note: string;

  @Prop({ default: [] })
  changes: any[];

  @Prop({ default: [] })
  warnings: any[];

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.USERS })
  approved_by;

  @Prop({ default: 0 })
  approved_at: number;

  @Prop({ default: 0 })
  applied_at: number;

  @Prop({ default: 0 })
  rolled_back_at: number;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: 0 })
  updated_at: number;
}

export const ChangeRequestSchema = SchemaFactory.createForClass(tbl_change_request);

ChangeRequestSchema.index({ type: 1, status: 1, created_at: -1 });
ChangeRequestSchema.index({ created_by_type: 1, created_at: -1 });
