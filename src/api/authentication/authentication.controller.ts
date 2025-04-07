import { Controller, Get, Post, Put, Req, Res } from '@nestjs/common';
import { Response } from "express";
import { to } from 'await-to-js';
import * as jwt from 'jsonwebtoken';
import { CONST, ENUM_STATUS } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { AuthenticationService } from './authentication.service';
import { UsersService } from '../home/users/users.service';

const properties = [
    'phone',
    'password',
    'new_password',
    'confirm_password'
];
@Controller('auth/v1')
export class AuthenticationController {
    constructor(
        private readonly authService: AuthenticationService,
        private readonly validateInputService: ValidateInputService,
        private readonly userManagerService:UsersService,
      ) { }
      @Post("login")
      async login(@Req() req: IRequest, @Res() res: Response) {
        try {
            let error: any, result: any,success:any;
  
            [error, success] = await to(Promise.all([
              this.validateInputService.validatePassword(req.body.password),
              this.validateInputService.validateUserName(req.body.username)
            ]));
            if (error) {
              return Api_Respone(res, 400, {}, error);
            } else {
              [error, result] = await to(this.authService.validateUser(req.body.username, req.body.password));
              if (error) {
                return Api_Respone(res, 400, {}, error);
              }
              else {

                if (result.status != ENUM_STATUS.ACTIVE) {
                  return Api_Respone(res, 400, false, "Tài khoản đã bị khóa bởi quản trị, vui lòng liên hệ quản trị viên để biết thêm thông tin");
                }
                  await this.userManagerService.update(result._id,{last_login:Date.now()});
  
                  let payload_access_token: Object = {
                    id: result._id,
                    exp: Date.now() + 8*60*60*1000
                  };
  
                  let payload_refresh_token: Object = {
                    id: result._id,
                    exp: Date.now() + 30*86400000
                  };
                    let access_token = await jwt.sign(payload_access_token, process.env.JWT_SECRET);
                    let refresh_token = await jwt.sign(payload_refresh_token, process.env.REFRESH_TOKEN_SECRET);
  
  
                    let data = {
                      fullname:result.fullname,
                      id: result.id,
                      phone:result.phone,
                      status:result.status,
                      group:result?.group,
                    };
                    return Api_Respone(res
                      .cookie('x_access_token',access_token,{httpOnly:true, maxAge: 30*86400000})
                      .cookie('x_refresh_token',refresh_token,{httpOnly:true,maxAge:30*86400000}), 200, data, CONST.MESSAGE.SUCCESS);
                }
              }
        } catch (error) {
          return Api_Respone(res, 500, {},CONST.MESSAGE.ERROR);
        }
      }
      @Get("/check_session")
      async checkSessionToken(@Req() req: IRequest, @Res() res: Response) {
        try {
          let token:string = req.cookies["x_access_token"]?.toString();
          let refresh_token = req.cookies["x_refresh_token"]?.toString();

          if (token) {
            const decoded: any = jwt.verify(token, process.env.JWT_SECRET);
            const user = await this.userManagerService.getOneById(decoded.id);
            if (!user) {
              return Api_Respone(res, 401, false, "Không thể xác thực");
            }else if (decoded.exp < Date.now()) {

              let decoded_refresh_token: any = jwt.verify(refresh_token, process.env.REFRESH_TOKEN_SECRET);

              if(!decoded_refresh_token){
                return Api_Respone(res, 401, false, "Phiên đã hết hạn, vui lòng đăng nhập lại")
              }else{
                if(decoded_refresh_token.exp >= Date.now()){

                  let payload_access_token: Object = {
                    id: user._id,
                    exp: Date.now() + 15*60*1000
                  };
                  let access_token = await jwt.sign(payload_access_token, process.env.JWT_SECRET);

                  res.cookie('x_access_token',access_token,{httpOnly:true, maxAge:  30*86400000})
                  return Api_Respone(res, 200, true, CONST.MESSAGE.SUCCESS)

                }else{
                  return Api_Respone(res, 401, false, "Phiên đã hết hạn, vui lòng đăng nhập lại");
                }
              }
            }
            else {
              return Api_Respone(res, 200, true, CONST.MESSAGE.SUCCESS)
            }
          } else {
            return Api_Respone(res, 401, false, "Không thể xác thực")
          }
        } catch (error) {
          return Api_Respone(res, 401,false, CONST.MESSAGE.ERROR);
        }
      }
     
      @Put("change_password")
      async changePassword(@Req() req: IRequest, @Res() res: Response) {
        try {
        
          let error: any, result: any;
          [error, result] = await to(this.validateInputService.validateInput(req.body, properties, ['phone']));
    
          if (error) {
    
            return Api_Respone(res, 400, {}, error);
    
          } else {
    
            let { password, new_password, confirm_password } = req.body;

            [error, result] = await to(Promise.all([
              this.authService.checkInputPassword(password, new_password, confirm_password),
              this.validateInputService.validatePassword(password),
              this.validateInputService.validatePassword(new_password),
              this.authService.checkPassword(req.userId, password)
            ]));
    
            if (error) {
    
              return Api_Respone(res, 400, {}, error);
    
            } else {
    
              await this.authService.changePassword(req.userId, new_password);
              return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            }
          }
        } catch (error) {
          return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
      }
      @Post("sign_out")
      async sign_out(@Req() req: IRequest, @Res() res: Response) {
        try {
          return Api_Respone(res.clearCookie('x_access_token').clearCookie('x_refresh_token'), 200, {}, CONST.MESSAGE.SUCCESS);
        } catch (error) {
          return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    
      }
}
