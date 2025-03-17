import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { DatabaseModule } from 'src/database/database.module';
import { AuthMiddleware } from 'src/middleware';
import { MeController } from './me.controller';

@Module({
  controllers: [MeController],
  imports: [DatabaseModule]
})
export class MeModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(MeController)
  }
}