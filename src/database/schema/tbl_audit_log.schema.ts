import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME } from 'src/constants';

@Schema()
export class tbl_audit_log extends Document<any> {

  @Prop({ default: 'user' })
  actor_type: string;

  @Prop({ default: null, type: mongoose.Schema.Types.ObjectId, ref: DATABASE_NAME.USERS })
  actor_id;

  @Prop({ default: '' })
  actor_name: string;

  @Prop({ default: '', required: true })
  action: string;

  @Prop({ default: '', required: true })
  entity_type: string;

  @Prop({ default: '' })
  entity_id: string;

  @Prop({ type: mongoose.Schema.Types.Mixed, default: {} })
  old_data: any;

  @Prop({ type: mongoose.Schema.Types.Mixed, default: {} })
  new_data: any;

  @Prop({ default: '' })
  reason: string;

  @Prop({ default: '' })
  ip_address: string;

  @Prop({ default: '' })
  user_agent: string;

  @Prop({ default: 0 })
  created_at: number;
}

export const AuditLogSchema = SchemaFactory.createForClass(tbl_audit_log);

AuditLogSchema.index({ entity_type: 1, entity_id: 1, created_at: -1 });
AuditLogSchema.index({ actor_type: 1, action: 1, created_at: -1 });
