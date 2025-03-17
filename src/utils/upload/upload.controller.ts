import { Controller, HttpException, HttpStatus, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Api_Respone } from '../api_response';
import * as FormData from 'form-data';
import { CONST } from 'src/constants';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';
let fs = require('fs');

const multerOptions = {
  // Enable file size limits
  limits: {
      fileSize: 10 * 1024 * 1024,
  },
  // Check the mimetypes to allow for upload
  fileFilter: (req: any, file: any, cb: any) => {
      if (file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          // Allow storage of file
          cb(null, true);
      } else {
          // Reject file
          cb(new HttpException(`Unsupported file type ${extname(file.originalname)}`, HttpStatus.BAD_REQUEST), false);
      }
  },
  // Storage properties
  storage: diskStorage({
      // Destination storage path details
      destination: (req: any, file: any, cb: any) => {
          const uploadPath = "uploads";
          // Create folder if doesn't exist
          if (!existsSync(uploadPath)) {
              mkdirSync(uploadPath);
          }
          cb(null, uploadPath);
      },
      // File modification details
      filename: (req: any, file: any, cb: any) => {
          // Calling the callback passing the random name generated with the original extension name
          cb(null, `${uuid()}${extname(file.originalname)}`);
      },
  }),
};
@Controller('v1/uploads')
export class UploadController {
    constructor(
      private readonly httpService:HttpService
      ) {}

  @Post()
  @UseInterceptors(FileInterceptor('file',multerOptions))
    async uploadImage(@Res() res,@UploadedFile() file: Express.Multer.File) {
      try {
        let data:FormData = new FormData();

        data.append('file',fs.createReadStream(file.path));
        lastValueFrom(this.httpService.post(process.env.CLOUDFLARE_URL,data,{headers: {'Authorization': `Bearer ${process.env.CLOUDFLARE_TOKEN}`,...data.getHeaders()}}))
        .then(response=>{
          return Api_Respone(res, 200,response.data, CONST.MESSAGE.SUCCESS);
        })
        .catch(()=>   { 
           return Api_Respone(res, 400,{},CONST.MESSAGE.ERROR);
        });
      } catch (error) {
        return Api_Respone(res, 500, {},file);
      }
      
  }
}
