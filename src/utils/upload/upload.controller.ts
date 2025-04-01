import { Controller, Get, HttpException, HttpStatus, Param, Post, Req, Res, UploadedFile, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Api_Respone } from '../api_response';
import * as FormData from 'form-data';
import { CONST } from 'src/constants';
import { HttpService } from '@nestjs/axios';
import { lastValueFrom } from 'rxjs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { Response } from 'express';
import { createReadStream, existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { IRequest } from 'src/interfaces';
let fs = require('fs');

const multerOptions = {
  // Enable file size limits
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
  // Check the mimetypes to allow for upload
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype.match(/\/(jpg|jpeg|png|mp4|quicktime|x-quicktime|hevc|h265|3gpp|x-m4v)$/)) {
      // Allow storage of file
      cb(null, true);
    } else {
      // Reject file
      cb(new HttpException(`Không hỗ trợ định dạng ${extname(file.originalname)}`, HttpStatus.BAD_REQUEST), false);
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
@Controller('')
export class UploadController {
  constructor(
    private readonly httpService: HttpService
  ) { }

  @Post('home/v1/uploads')
  @UseInterceptors(FileInterceptor('file', multerOptions))
  async uploadFile(@Res() res, @UploadedFile() file: Express.Multer.File) {
    try {
      return Api_Respone(res, 200, { path: `/uploads/${file.filename}` }, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
  @Post('home/v1/uploads/multiples')
  @UseInterceptors(FilesInterceptor('files',10, multerOptions))
  async uploadMultiple(@Res() res,@UploadedFiles() files: Express.Multer.File[]) {
    try {
    return Api_Respone(res, 200, {lists: files.map(file => ({ path: `\\${file.path}` }))}, CONST.MESSAGE.SUCCESS);
  } catch (error) {
    return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
  }
  }
  @Get('/uploads/:filename')
  async getImage(@Req() req: IRequest, @Res() res: Response) {
    try{
      let filePath = join(process.cwd(), 'uploads', req.params.filename);

      if (!fs.existsSync(filePath)) {
        res.setHeader('Content-Type', 'image/png'); // Hoặc kiểu file khác tùy bạn
        return res.send(Buffer.alloc(0)); // Gửi file rỗng
      }
      return res.sendFile(filePath);  // ✅ Now `sendFile()` works
    }catch(e){
      res.setHeader('Content-Type', 'image/png'); // Hoặc kiểu file khác tùy bạn
      return res.send(Buffer.alloc(0)); // Gửi file rỗng
    }
  }
  //   async uploadImage(@Res() res,@UploadedFile() file: Express.Multer.File) {
  //     try {
  //       let data:FormData = new FormData();

  //       data.append('file',fs.createReadStream(file.path));
  //       lastValueFrom(this.httpService.post(process.env.CLOUDFLARE_URL,data,{headers: {'Authorization': `Bearer ${process.env.CLOUDFLARE_TOKEN}`,...data.getHeaders()}}))
  //       .then(response=>{
  //         return Api_Respone(res, 200,response.data, CONST.MESSAGE.SUCCESS);
  //       })
  //       .catch((error)=>   { 
  //          return Api_Respone(res, 400,{},CONST.MESSAGE.ERROR);
  //       });
  //     } catch (error) {
  //       return Api_Respone(res, 500, {},file);
  //     }

  // }

}
