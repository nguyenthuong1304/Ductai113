import { Controller, Delete, Get, Patch, Post, Req, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { v4 as uuid } from 'uuid';
import { Response } from 'express';
import { Api_Respone } from 'src/utils/api_response';
import { CONST } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { AiApiService } from './ai-api.service';
import { ApiAccessGuard } from './api-access.guard';
import { RequiredScopes } from './required-scopes.decorator';

const imageUploadOptions = {
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
      cb(null, true);
    } else {
      cb(new Error(`Không hỗ trợ định dạng ${extname(file.originalname)}`), false);
    }
  },
  storage: diskStorage({
    destination: (req: any, file: any, cb: any) => {
      const uploadPath = 'uploads';
      if (!existsSync(uploadPath)) {
        mkdirSync(uploadPath);
      }
      cb(null, uploadPath);
    },
    filename: (req: any, file: any, cb: any) => {
      cb(null, `${uuid()}${extname(file.originalname)}`);
    },
  }),
};

@UseGuards(ApiAccessGuard)
@Controller('')
export class AiApiController {
  constructor(private readonly aiApiService: AiApiService) {}

  @Get('products/search')
  @RequiredScopes('product:read')
  async searchProducts(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.searchProducts(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('products')
  @RequiredScopes('product:read')
  async getProducts(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getProducts(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('products/:id')
  @RequiredScopes('product:read')
  async getProductDetail(@Req() req: IRequest, @Res() res: Response) {
    try {
      const product = await this.aiApiService.getProductDetail(req.params.id);
      if (!product) {
        return Api_Respone(res, 400, {}, 'Sản phẩm không tồn tại');
      }
      return Api_Respone(res, 200, product, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('products')
  @RequiredScopes('product:create')
  async createProduct(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.createProduct(req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Patch('products/:id')
  @RequiredScopes('product:update')
  async updateProduct(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.updateProduct(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Patch('products/:id/status')
  @RequiredScopes('product:update')
  async updateProductStatus(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.updateProductStatus(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('prices')
  @RequiredScopes('price:read')
  async getPrices(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getPrices(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Patch('products/:id/price')
  @RequiredScopes('price:update')
  async updateProductPrice(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.updateProductPrice(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('products/:id/price-history')
  @RequiredScopes('price:read')
  async getProductPriceHistory(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getPriceHistory(req.params.id, req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('products/:id/price/rollback')
  @RequiredScopes('rollback:create')
  async rollbackProductPrice(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.rollbackProductPrice(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('media')
  @RequiredScopes('media:read')
  async getMedia(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getMedia(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('products/:id/images')
  @RequiredScopes('media:read')
  async getProductImages(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getProductImages(req.params.id);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('media/upload')
  @RequiredScopes('media:upload')
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  async uploadMedia(@Req() req: IRequest, @Res() res: Response, @UploadedFile() file: Express.Multer.File) {
    try {
      if (!file) {
        return Api_Respone(res, 400, {}, 'Thiếu file ảnh');
      }
      const data = await this.aiApiService.createUploadedMedia(file, req.body, req);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('products/:id/images')
  @RequiredScopes('media:update')
  async assignImageToProduct(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.assignImageToProduct(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Delete('products/:id/images/:image_id')
  @RequiredScopes('media:update')
  async removeProductImage(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.removeProductImage(req.params.id, req.params.image_id, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('ai/catalog')
  @RequiredScopes('product:read', 'price:read', 'media:read')
  async getAiCatalog(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getAiCatalog(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('ai/price-update-preview')
  @RequiredScopes('price:update')
  async priceUpdatePreview(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.createPriceUpdatePreview(req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('ai/price-update-apply')
  @RequiredScopes('price:update')
  async priceUpdateApply(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.applyPriceUpdatePreview(req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('audit-logs')
  @RequiredScopes('audit:read')
  async getAuditLogs(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getAuditLogs(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Get('change-requests')
  @RequiredScopes('audit:read')
  async getChangeRequests(@Req() req: IRequest, @Res() res: Response) {
    try {
      const data = await this.aiApiService.getChangeRequests(req.query);
      return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('change-requests')
  @RequiredScopes('product:update')
  async createChangeRequest(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.createChangeRequest(req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('change-requests/:id/approve')
  @RequiredScopes('product:update')
  async approveChangeRequest(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.approveChangeRequest(req.params.id, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('change-requests/:id/reject')
  @RequiredScopes('product:update')
  async rejectChangeRequest(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.rejectChangeRequest(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('change-requests/:id/apply')
  @RequiredScopes('product:update')
  async applyChangeRequest(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.applyChangeRequest(req.params.id, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }

  @Post('change-requests/:id/rollback')
  @RequiredScopes('rollback:create')
  async rollbackChangeRequest(@Req() req: IRequest, @Res() res: Response) {
    try {
      const result = await this.aiApiService.rollbackChangeRequest(req.params.id, req.body, req);
      return Api_Respone(res, result.status, result.data, result.message);
    } catch (error) {
      return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
    }
  }
}
