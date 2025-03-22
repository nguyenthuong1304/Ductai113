import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { StorageImageDetailController } from './storage-image-detail.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [StorageImageDetailController]
})
export class StorageImageDetailModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(StorageImageDetailController)
  }
}
