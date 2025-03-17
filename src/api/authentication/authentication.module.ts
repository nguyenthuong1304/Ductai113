import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { AuthenticationController } from './authentication.controller';
import { DatabaseModule } from 'src/database/database.module';
import { AuthMiddleware } from 'src/middleware';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
    DatabaseModule,
    HttpModule
  ],
  controllers: [AuthenticationController],
})
export class AuthenticationModule implements NestModule {
  configure(consumer:MiddlewareConsumer){
    consumer
    .apply(AuthMiddleware)
    .forRoutes(
      {
        path:'auth/v1/change_password',method:RequestMethod.PUT
      }
  )
}
}
