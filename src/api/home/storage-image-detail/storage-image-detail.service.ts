import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_storage_image_detail } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class StorageImageDetailService extends BaseService<tbl_storage_image_detail> {
    constructor(
      @InjectModel(DATABASE_NAME.STORAGE_IMAGE_DETAIL)
      private readonly _model: Model<tbl_storage_image_detail>,
    ) {
      super(_model);
    }
  }

