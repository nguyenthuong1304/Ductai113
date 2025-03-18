import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import helmet from "helmet";
import * as cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { NestExpressApplication } from '@nestjs/platform-express';

import { AppClusterService } from './app-cluster.service';
import { join } from 'path';

async function bootstrap() {
  // let app = await NestFactory.create(AppModule, { cors: true });
  let app = await NestFactory.create<NestExpressApplication>(AppModule,{ cors: true },);

  let apiLimiter = rateLimit({
	  windowMs: 2 * 60 * 1000, // 15 minutes
	  max: 5, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
	  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
	  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  });

  app.use('/auth/v1/login', apiLimiter);
  app.use('/auth/v1/sign_up', apiLimiter);
  app.useStaticAssets(join(process.cwd(), 'uploads')); // Serve static images

  app.use(cookieParser());
  app.use(helmet(
    {
      xssFilter: false,
    }
  ));

  await app.listen(process.env.PORT);
}
bootstrap();

// AppClusterService.clusterize(bootstrap)