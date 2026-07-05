import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DATABASE_NAME } from 'src/constants';
import {
  AuditLogSchema,
  CategorySchema,
  ChangeRequestSchema,
  ClassifySchema,
  MediaSchema,
  PartnerSchema,
  PriceHistorySchema,
  PriceListDetailSchema,
  PriceListSchema,
  ProductSchema,
  StorageImageDetailSchema,
  StorageImageSchema,
  UserSchema,
} from 'src/database/schema';
import { DatabaseModule } from 'src/database/database.module';
import { AiApiController } from './ai-api.controller';
import { AiApiService } from './ai-api.service';
import { ApiAccessGuard } from './api-access.guard';
import { ApiTokenController } from './api-token.controller';
import { HealthController } from './health.controller';

@Module({
  imports: [
    DatabaseModule,
    MongooseModule.forFeature([
      { name: DATABASE_NAME.USERS, schema: UserSchema },
      { name: DATABASE_NAME.PRODUCT, schema: ProductSchema },
      { name: DATABASE_NAME.CATEGORY, schema: CategorySchema },
      { name: DATABASE_NAME.CLASSIFY, schema: ClassifySchema },
      { name: DATABASE_NAME.PRICE_LIST, schema: PriceListSchema },
      { name: DATABASE_NAME.PRICE_LIST_DETAIL, schema: PriceListDetailSchema },
      { name: DATABASE_NAME.PARTNER, schema: PartnerSchema },
      { name: DATABASE_NAME.STORAGE_IMAGE, schema: StorageImageSchema },
      { name: DATABASE_NAME.STORAGE_IMAGE_DETAIL, schema: StorageImageDetailSchema },
      { name: DATABASE_NAME.MEDIA, schema: MediaSchema },
      { name: DATABASE_NAME.AUDIT_LOG, schema: AuditLogSchema },
      { name: DATABASE_NAME.PRICE_HISTORY, schema: PriceHistorySchema },
      { name: DATABASE_NAME.CHANGE_REQUEST, schema: ChangeRequestSchema },
    ]),
  ],
  controllers: [AiApiController, ApiTokenController, HealthController],
  providers: [AiApiService, ApiAccessGuard],
})
export class AiApiModule {}
