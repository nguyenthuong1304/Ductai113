import { Injectable } from '@nestjs/common';
import { Document, Model } from 'mongoose';
import { IBase } from 'src/interfaces';

@Injectable()
export class BaseService<T extends Document> implements IBase {
  constructor(private readonly model: Model<T>) {}
  async insert(entity) {
    entity.created_at = Date.now();
    const item = await this.model.create(entity);

    return item;
  }
  async insertMany(entity_list) {
    const item = await this.model.insertMany(entity_list);

    return item;
  }
  async getAll(
    filter: any,
    page_index: number,
    page_size: number,
  ): Promise<any> {
    const aggArr = [
      ...filter,
      {
        $skip: page_size * (page_index - 1),
      },
      {
        $limit: page_size,
      },
    ];
    const items = await this.model.aggregate(aggArr);

    const total: any = await this.model.aggregate(filter).count('total');

    const count = total.length == 0 ? 0 : total[0].total;

    return {
      page_index,
      page_size,
      items,
      total: count,
    };
  }
  async getAllItems(filter:any,filter_count:any,page_index: number, page_size: number): Promise<any> {

    const [items,total] = await Promise.all([
      this.model.aggregate(filter),
      this.model.aggregate(filter_count).count("total")
    ]);

    let count = total.length == 0 ? 0 : total[0].total;

    return {
      page_index,
      page_size,
      items,
      total:count
    };
  }
  async getOneById(id: string) {
    const item = await this.model.findById(id).exec();
    return item;
  }
  async getOne(filter: {}) {
    const item = await this.model.findOne(filter).exec();
    return item;
  }
  async update(id: string, entity: any) {
    const item = await this.model.findByIdAndUpdate(id, entity, { new: true });
    return item;
  }
  async updateMany(filter: any, entity: any) {
    const item = await this.model.updateMany(filter, entity, { new: true });
    return item;
  }
  async remove(id: string) {
    const item = await this.model.findByIdAndRemove(id);
    return item;
  }
  async removeMany(filter: any) {
    const item = await this.model.deleteMany(filter);
    return item;
  }
  async getFilters(filter) {
    const item = await this.model.aggregate(filter).exec();
    return item;
  };

  async getOneFilters(filter) {
    const item = await this.model.aggregate(filter).exec();
    return item.length > 0 ? item[0]:null ;
  };
}
