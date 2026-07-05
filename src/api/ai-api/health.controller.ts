import { Controller, Get, Res } from '@nestjs/common';
import { Response } from 'express';
import { CONST } from 'src/constants';
import { Api_Respone } from 'src/utils/api_response';
import { AiApiService } from './ai-api.service';

@Controller('')
export class HealthController {
  constructor(private readonly aiApiService: AiApiService) {}

  @Get('health')
  async getHealth(@Res() res: Response) {
    try {
      const data = await this.aiApiService.getHealth();
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
}
