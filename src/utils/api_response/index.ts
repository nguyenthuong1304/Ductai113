import { Response } from 'express';
export const Api_Respone = (res: Response,status: number,data: any,message: any) => {
  const result = {
    statusCode: status,
    message,
    data,
  };
  return res.status(status).json(result);
};
