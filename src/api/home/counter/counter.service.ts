import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DATABASE_NAME } from 'src/constants';
import { tbl_counter } from 'src/database/schema';
import { BaseService } from 'src/shared/base.service';

@Injectable()
export class CounterService extends BaseService<tbl_counter> {
    constructor(
        @InjectModel(DATABASE_NAME.COUNTER)
        private readonly _model: Model<tbl_counter>,
    ) {
        super(_model);
    }

    async getNextCounter(name) {
        const counter = await this._model.findOneAndUpdate(
            name, // ID của counter
            {
                $inc: { count: 1 },
                $setOnInsert: { name }
            }, // Tăng giá trị `seq` lên 1
            { new: true, upsert: true } // Tạo mới nếu chưa tồn tại
        );
        return counter.count;
    }
}
