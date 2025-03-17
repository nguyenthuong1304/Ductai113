import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_classify } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class ClassifyService extends BaseService<tbl_classify> {
    constructor(
      @InjectModel(DATABASE_NAME.CLASSIFY)
      private readonly _model: Model<tbl_classify>,
    ) {
      super(_model);
    }
    async checkOrderNumber(order_number:string,product_id:string){
      return new Promise(async (resolve,reject)=>{
        let check = await this._model.findOne({order_number,product_id});
  
        if(check){
          reject("Số thứ tự sắp xếp đã tồn tại");
        }else{
          resolve(true);
        }
      })
    }
  }
