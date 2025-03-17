import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [ DatabaseModule],
  controllers: [ProductsController]
})
export class ProductsModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(ProductsController)
  }
}
