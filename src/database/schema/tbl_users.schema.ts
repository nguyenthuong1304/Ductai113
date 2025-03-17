import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { CONST, DATABASE_NAME, ROLE, ENUM_STATUS } from 'src/constants';
import { v4 as uuid } from 'uuid';
import * as mongoose from 'mongoose';
@Schema({autoIndex: true})
export class tbl_user extends Document {

  @Prop({ default: '',maxlength: 20 ,required: true })
  username: string;

  @Prop({ default: '',maxlength: 30 ,required: true })
  fullname: string;

  @Prop({  required: true,length:10,default: '' })
  phone: string;

  @Prop({ required: true, default: '' })
  password: string;

  @Prop({ required: true, default: uuid() })
  token_verify: string;

  @Prop({ default: Date.now() })
  created_at: number;

  @Prop({required: true,enum: [ROLE.ADMIN,ROLE.SUPER_ADMIN,ROLE.USER],default: ROLE.USER})
  group: string;

  @Prop({ default: ENUM_STATUS.ACTIVE })
  status: string;

}

export const UserSchema = SchemaFactory.createForClass(tbl_user);
UserSchema.index({username:1},{unique:true});
UserSchema.index({fullname:"text",phone:"text",status:1});

