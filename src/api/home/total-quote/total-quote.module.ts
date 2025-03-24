import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { TotalQuoteController } from './total-quote.controller';
import { AuthMiddleware } from 'src/middleware';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [TotalQuoteController]
})
export class TotalQuoteModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(TotalQuoteController)
  }
}