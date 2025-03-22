import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_category, tbl_storage_image } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class StorageImageService extends BaseService<tbl_storage_image> {
    constructor(
      @InjectModel(DATABASE_NAME.STORAGE_IMAGE)
      private readonly _model: Model<tbl_storage_image>,
    ) {
      super(_model);
    }
  }
