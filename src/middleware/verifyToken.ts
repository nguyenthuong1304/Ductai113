import { NestMiddleware, Injectable } from '@nestjs/common';
import { Response, NextFunction } from 'express';
import { IRequest } from '../interfaces';
import * as jwt from 'jsonwebtoken';
import { Api_Respone } from 'src/utils/api_response';
import { UsersService } from 'src/api/home/users/users.service';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  constructor(
    private readonly userService: UsersService,
    ) {}

  async use(req: IRequest, res: Response, next: NextFunction) {
    try {
      let access_token = req.cookies["x_access_token"].toString();
      let refresh_token = req.cookies["x_refresh_token"].toString();

      if (access_token) {

        let decoded: any = jwt.verify(access_token, process.env.JWT_SECRET);
        let user = await this.userService.getOneById(decoded.id);
        if (!user) {
          return Api_Respone(res, 401, {}, "Không thể xác thực")
        };


        req.userId = decoded.id;
        req.group = user.group;
        if(decoded.exp > Date.now()){
          
          return next();

        }else{
          let decoded_refresh_token: any = jwt.verify(refresh_token, process.env.REFRESH_TOKEN_SECRET);

          if(!decoded_refresh_token){
            return Api_Respone(res, 401, {}, "Phiên đã hết hạn, vui lòng đăng nhập lại")
          }else{
            if(decoded_refresh_token.id == decoded.id){

              if(decoded_refresh_token.exp >= Date.now()){

                let payload_access_token: Object = {
                  id:  decoded.id,
                  exp: Date.now() + 15*60*1000
                };

                let token = await jwt.sign(payload_access_token, process.env.JWT_SECRET);

                res.cookie('x_access_token',token,{httpOnly:true});

                return next();

              }else{
              return Api_Respone(res, 401, {}, "Phiên đã hết hạn, vui lòng đăng nhập lại")
            }
          }
          else{
            return Api_Respone(res, 401, {}, "Phiên đã hết hạn, vui lòng đăng nhập lại");
          }
        }
        }
       }else{
            return Api_Respone(res, 401, {}, "Không thể xác thực")
        }
      } catch (error) {
        return Api_Respone(res, 401, {}, "Không thể xác thực")
    }
  }
}
