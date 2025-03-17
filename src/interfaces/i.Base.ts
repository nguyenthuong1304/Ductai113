export interface IBase {
  insert(entity: any);

  getAll(filter: any, page: number, page_size: number): Promise<any>;

  getAllItems(filter:any,filter_count:any,page:number,page_size:number):Promise<any>;

  getOneById(id: string);

  getOne(filter);

  update(id: string, entity: any);

  remove(id: string): any;

  removeMany(filter: any): any;

  getFilters(filter);

  getOneFilters(filter);
}
