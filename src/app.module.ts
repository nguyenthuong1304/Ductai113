import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from './api/authentication/authentication.module';
import { MeModule } from './api/home/me/me.module';
import { UsersModule } from './api/home/users/users.module';
import { DatabaseModule } from './database/database.module';
import { UploadModule } from './utils/upload/upload.module';
import { ScheduleModule } from '@nestjs/schedule';
import { CategoryModule } from './api/home/category/category.module';
import { ClassifyModule } from './api/home/classify/classify.module';
import { PartnersModule } from './api/home/partners/partners.module';
import { PriceListsModule } from './api/home/price-lists/price-lists.module';
import { ProductsModule } from './api/home/products/products.module';
import { PriceListDetailModule } from './api/home/price-list-detail/price-list-detail.module';
import { StorageImageModule } from './api/home/storage-image/storage-image.module';
import { StorageImageDetailModule } from './api/home/storage-image-detail/storage-image-detail.module';
import { TotalQuoteModule } from './api/home/total-quote/total-quote.module';
import { AiApiModule } from './api/ai-api/ai-api.module';

@Module({
  imports: [
    ConfigModule.forRoot({ envFilePath: '.env' }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    AuthenticationModule,
    UploadModule,

    CategoryModule,
    ClassifyModule,
    PartnersModule,
    PriceListsModule,
    PriceListDetailModule,
    TotalQuoteModule,
    AiApiModule,
    ProductsModule,
    StorageImageModule,
    StorageImageDetailModule,

    UsersModule,
    MeModule,

  ],
})
export class AppModule {}
