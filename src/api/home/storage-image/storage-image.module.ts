import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { StorageImageController } from './storage-image.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [ DatabaseModule],
  controllers: [StorageImageController]
})
export class StorageImageModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(StorageImageController)
  }
}

