import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import * as mongoose from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';

@Schema()
export class tbl_partner extends Document<any> {

  @Prop({ default: 0 })
  id: number;

  @Prop({ default: '',required: true })
  name: string;

  @Prop({ default: '', maxlength:50, required: true })
  phone: string;

  @Prop({ default: '',required: true })
  address: string;

  @Prop({ default: '',required: true })
  mst: string;
  
  @Prop({required: true,type: mongoose.Schema.Types.ObjectId,ref: DATABASE_NAME.USERS})
  created_by;

  @Prop({ default: 0 })
  created_at: number;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;
}

export const PartnerSchema = SchemaFactory.createForClass(tbl_partner);

PartnerSchema.index({name:"text",phone:"text",address:"text",mst:"text"});
PartnerSchema.index({created_at:-1});