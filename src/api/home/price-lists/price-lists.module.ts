import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { PriceListsService } from './price-lists.service';
import { PriceListsController } from './price-lists.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [ DatabaseModule],
  controllers: [PriceListsController]
})
export class PriceListsModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(PriceListsController)
  }
}

