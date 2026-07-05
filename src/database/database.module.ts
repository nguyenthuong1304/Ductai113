import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DATABASE_NAME } from 'src/constants';
import {
  CategorySchema,
  AuditLogSchema,
  ChangeRequestSchema,
  ClassifySchema,
  CounterSchema,
  MediaSchema,
  PartnerSchema,
  PriceHistorySchema,
  PriceListDetailSchema,
  PriceListSchema,
  ProductSchema,
  StorageImageDetailSchema,
  StorageImageSchema,
  TotalQuoteSchema,
  UserSchema,
} from 'src/database/schema';
import { UsersService } from 'src/api/home/users/users.service';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { AuthenticationService } from 'src/api/authentication/authentication.service';
import { MeService } from 'src/api/home/me/me.service';
import { ExcelService } from 'src/shared/excel/excel.service';
import { CategoryService } from 'src/api/home/category/category.service';
import { ClassifyService } from 'src/api/home/classify/classify.service';
import { PartnersService } from 'src/api/home/partners/partners.service';
import { PriceListsService } from 'src/api/home/price-lists/price-lists.service';
import { ProductsService } from 'src/api/home/products/products.service';
import { PriceListDetailService } from 'src/api/home/price-list-detail/price-list-detail.service';
import { CounterService } from 'src/api/home/counter/counter.service';
import { StorageImageService } from 'src/api/home/storage-image/storage-image.service';
import { StorageImageDetailService } from 'src/api/home/storage-image-detail/storage-image-detail.service';
import { TotalQuoteService } from 'src/api/home/total-quote/total-quote.service';


@Global()
@Module({
  imports: [
    MongooseModule.forRoot(`mongodb://0.0.0.0:27017/seafood_north`),
    MongooseModule.forFeature([
      {
        name: DATABASE_NAME.USERS,
        schema: UserSchema,
      },
      {
        name: DATABASE_NAME.CATEGORY,
        schema: CategorySchema,
      },
      {
        name: DATABASE_NAME.CLASSIFY,
        schema: ClassifySchema,
      },
      {
        name: DATABASE_NAME.PARTNER,
        schema: PartnerSchema,
      },
      {
        name: DATABASE_NAME.PRICE_LIST,
        schema: PriceListSchema,
      },
      {
        name: DATABASE_NAME.PRODUCT,
        schema: ProductSchema,
      },
      {
        name: DATABASE_NAME.PRICE_LIST_DETAIL,
        schema: PriceListDetailSchema,
      },
      {
        name: DATABASE_NAME.TOTAL_QUOTE,
        schema: TotalQuoteSchema,
      },
      {
        name: DATABASE_NAME.COUNTER,
        schema :CounterSchema,
      },
      {
        name: DATABASE_NAME.STORAGE_IMAGE,
        schema :StorageImageSchema,
      },
      {
        name: DATABASE_NAME.STORAGE_IMAGE_DETAIL,
        schema :StorageImageDetailSchema,
      },
      {
        name: DATABASE_NAME.MEDIA,
        schema: MediaSchema,
      },
      {
        name: DATABASE_NAME.AUDIT_LOG,
        schema: AuditLogSchema,
      },
      {
        name: DATABASE_NAME.PRICE_HISTORY,
        schema: PriceHistorySchema,
      },
      {
        name: DATABASE_NAME.CHANGE_REQUEST,
        schema: ChangeRequestSchema,
      },
    ]),
  ],
  providers: [
    AuthenticationService,
    CategoryService,
    ClassifyService,
    PartnersService,
    PriceListsService,
    PriceListDetailService,
    ProductsService,
    CounterService,
    StorageImageService,
    StorageImageDetailService,
    TotalQuoteService,
    UsersService,
    MeService,
 
    ExcelService,
    ValidateInputService,

  ],
  exports: [
    AuthenticationService,
    CategoryService,
    ClassifyService,
    PartnersService,
    PriceListsService,
    PriceListDetailService,
    TotalQuoteService,
    ProductsService,
    CounterService,
    StorageImageService,
    StorageImageDetailService,

    UsersService,
    MeService,
    
    ExcelService,
    ValidateInputService,
  ],
})
export class DatabaseModule {}
