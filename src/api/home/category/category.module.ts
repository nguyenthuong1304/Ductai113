import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [ DatabaseModule],
  controllers: [CategoryController]
})
export class CategoryModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(CategoryController)
  }
}

