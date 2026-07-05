import { Request } from 'express';
export interface IRequest extends Request {
  userId: string;
  group:string,
  actorType?: string;
  actorName?: string;
  scopes?: string[];
}
