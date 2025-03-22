import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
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
    .exclude('home/v1/partner/:partner_id/price-list-detail-client')
    .forRoutes(PriceListsController)
  }
}
