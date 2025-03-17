import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_user } from 'src/database/schema';
import { v4 as uuid } from 'uuid';
@Injectable()
export class AuthenticationService {
    constructor(@InjectModel(DATABASE_NAME.USERS) 
    private readonly usersModel: Model<tbl_user>) { }

  async validateUser(username: string, password: string): Promise<any> {
    return new Promise(async (resolve, reject) => {
        let user = await this.usersModel.findOne({ username}).exec();
        if (!user) {
          reject("Tên đăng nhập hoặc mật khẩu không chính xác");
        }
        else {
          if (await bcrypt.compare(password, user.password)) {
            resolve(user);
          }
          else {
            reject("Tên đăng nhập hoặc mật khẩu không chính xác");
          }
        }
    })

  }
  async checkInputPassword(password: string, new_password: string, confirm_password: string): Promise<any> {
    return new Promise((resolve, reject) => {
        if (new_password !== confirm_password) {
          reject("Mật khẩu và xác thực mật khẩu không trùng");
        } else {
          if (password == new_password) {
            reject("Mật khẩu mới không được trùng mật khẩu hiện tại");
          } else {
            resolve(true);
          }
        }
    })
  }
  async checkInputPasswordAndConfirmPassword(new_password: string, confirm_password: string): Promise<any> {
    return new Promise((resolve, reject) => {
        if (new_password !== confirm_password) {
          reject("Mật khẩu và xác thực mật khẩu không trùng");
        } else {
            resolve(true);
        }
    })
  }
  async checkConfirmPassword(new_password: string, confirm_password: string): Promise<any> {
    return new Promise((resolve, reject) => {
        if (new_password !== confirm_password) {
          reject("Mật khẩu và xác thực mật khẩu không trùng");
        } else {
          resolve(true);
        }
    })
  }
  async checkPassword(id: string, password: string): Promise<any> {
    return new Promise(async (resolve, reject) => {
        let user = await this.usersModel.findById(id);
        if (!user) {
          reject("Tài khoản không tồn tại");
        } else {
          if (await bcrypt.compare(password, user.password)) {
            resolve(true);
          }
          else {
            reject("Mật khẩu hiện tại không chính xác");
          }
        }
    })
  }
  

  async changePassword(id: string, new_password: string){

    let password = await bcrypt.hash(new_password, 10);

    return await this.usersModel.findByIdAndUpdate(id,{password});

  }
  async checkTokenVerify(token_verify: string): Promise<any> {
    return new Promise(async (resolve, reject) => {
        let user = await this.usersModel.findOne({
          token_verify,
          expired_at: { $gte: Date.now() }
        });
        if (!user) {
          reject("Đường dẫn không chính xác hoặc đã hết hạn")
        } else {
          resolve(user._id);
        }
    })
  }
  async updateExpriedAt(id: string) {
    let expired_at = Date.now() + 30 * 60 * 1000;
    return await this.usersModel.findByIdAndUpdate(id, { expired_at });
  }
  async updateTokenVefify(token_verify: string) {
    return await this.usersModel.findOneAndUpdate(
          {
            token_verify,
          }, 
          {
            token_verify: uuid()
          }
        );
  }

  async checkExistEmail(email:string){
    return new Promise(async (resolve,reject)=>{
        let check = await this.usersModel.findOne({email});

        if(check){
          resolve(check);
        }else{
          reject(true);
        }
    })
  }
}
