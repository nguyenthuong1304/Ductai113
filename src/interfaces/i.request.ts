import { Request } from 'express';
export interface IRequest extends Request {
  userId: string;
  key:string,
  shop_id:string
}
