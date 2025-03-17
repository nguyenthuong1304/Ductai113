import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UsersController } from './users.controller';
import { DatabaseModule } from 'src/database/database.module';
import { AuthMiddleware } from 'src/middleware';

@Module({
  imports: [DatabaseModule],
  controllers: [UsersController],
})
export class UsersModule implements NestModule{
  configure(consumer : MiddlewareConsumer){
    consumer.apply(AuthMiddleware)
    .forRoutes(UsersController)
  }
}
