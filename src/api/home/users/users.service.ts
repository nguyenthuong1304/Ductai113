import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_user } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class UsersService extends BaseService<tbl_user> {
  constructor(
    @InjectModel(DATABASE_NAME.USERS)
    private readonly _model: Model<tbl_user>,
  ) {
    super(_model);
  }
  async getById(id:string){
    return await this._model.findById(id).populate('group_id');
  };
  async checkExistPhone(phone:string){
    return new Promise(async (resolve,reject)=>{
      let check = await this._model.findOne({phone});

      if(check){
        reject("Số điện thoại đã được đăng ký");
      }else{
        resolve(true);
      }
    })
  }
  async checkExistUserName(username:string){
    return new Promise(async (resolve,reject)=>{
      let check = await this._model.findOne({username});

      if(check){
        reject("Tên đăng nhập đã được đăng ký tài khoản");
      }else{
        resolve(true);
      }
    })
  }
  async checkUserId(user_id:string,key:string){
    return new Promise(async (resolve,reject)=>{
      let check = await this._model.findOne({_id:user_id,key});

      if(check){
        reject(true);
      }else{
        resolve("Tài khoản không tồn tại");
      }
    })
  }
  async checkExistUserId(user_id:string,key:string){
    return new Promise(async (resolve,reject)=>{
      let check = await this._model.findOne({_id:user_id,key});

      if(check){
        resolve(true);
      }else{
        reject("Tài khoản không tồn tại");
      }
    })
  }
}
