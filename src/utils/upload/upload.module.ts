import { HttpModule } from '@nestjs/axios';
import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { AuthMiddleware } from 'src/middleware';
import { UploadController } from './upload.controller';

@Module({
  imports:[
    MulterModule.register({
    dest:'./uploads',
    limits: {
      fileSize: 20 * 1024 * 1024, // Set the file size limit to 10MB
    },
  }), 
  HttpModule,
],
  controllers: [UploadController],
})
export class UploadModule implements NestModule {
  configure(consumer:MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes({
      path: 'home/v1/uploads',
      method: RequestMethod.POST, // Chỉ áp dụng cho GET requests
    })
  }
}
