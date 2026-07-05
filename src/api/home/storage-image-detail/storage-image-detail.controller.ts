import { Controller, Delete, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { StorageImageDetailService } from './storage-image-detail.service';
import to from 'await-to-js';
import { CONST, DATABASE_NAME, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { Api_Respone } from 'src/utils/api_response';
import { Types } from 'mongoose';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';

const properties = [
    'lists'
];
@UseGuards(PoliciesGuard)

@Controller('home/v1/storage-image')
export class StorageImageDetailController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly mainService: StorageImageDetailService
    ) { }

    @Post(':storage_id/detail')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let error: any, result: any;

            [error, result] = await to(this.validateInputService.validateInput(req.body, properties, []));

            if (error) {
                return Api_Respone(res, 400, {}, error);
            }
            else {
                let lists = req.body.lists;
                for(let image of lists){
                    image.storage_image_id = req.params.storage_id;
                }
                let image_lists = await this.mainService.insertMany(lists);
                return Api_Respone(res, 200, image_lists, CONST.MESSAGE.SUCCESS);
            }
        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
    @Get('/:storage_image_id/detail')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN,ROLE.USER] })
    async getAll(@Req() req: IRequest, @Res() res: Response) {
        try {

            let page_index: number = Number(req.query.page_index) ? Number(req.query.page_index) : 1;
            let page_size: number = Number(req.query.page_size) ? Number(req.query.page_size) : 10;

            let filter = [
                {
                    $match:{
                        storage_image_id: req.params.storage_image_id ? new Types.ObjectId(req.params.storage_image_id.toString()) : { $ne: null },
                    }
                },
                {
                    $sort: {
                        created_at: -1,
                    }
                },
                {
                    $skip: page_size * (page_index - 1)
                },
                {
                    $limit: page_size
                },
                {
                    $project: {
                        _id: 1,
                        image:1,
                        created_at: 1,
                        status: 1,
                    }
                },
            ]

            let filter_count = [
                {
                    $match:{
                        storage_image_id: req.params.storage_image_id ? new Types.ObjectId(req.params.storage_image_id.toString()) : { $ne: null },
                    }
                },
            ];
            let data = await this.mainService.getAllItems(filter, filter_count, page_index, page_size);

            return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Get('/detail')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN,ROLE.USER] })
    async getAllImages(@Req() req: IRequest, @Res() res: Response) {
        try {

            let text = req.query.text ? req.query.text.toString().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;

            let page_index: number = Number(req.query.page_index) ? Number(req.query.page_index) : 1;
            let page_size: number = Number(req.query.page_size) ? Number(req.query.page_size) : 10;

            let match: any = {};

            if (req.query.storage_image_id) {
                if (!Types.ObjectId.isValid(req.query.storage_image_id.toString())) {
                    return Api_Respone(res, 400, {}, "Kho ảnh không hợp lệ");
                }
                match.storage_image_id = new Types.ObjectId(req.query.storage_image_id.toString());
            }

            let lookup_storage_image = {
                $lookup: {
                    from: DATABASE_NAME.STORAGE_IMAGE,
                    localField: "storage_image_id",
                    foreignField: "_id",
                    as: "storage_image",
                }
            };

            let unwind_storage_image = {
                $unwind: {
                    path: "$storage_image",
                    preserveNullAndEmptyArrays: true
                },
            };

            let filter_text = text ? [
                {
                    $match: {
                        "storage_image.name": {
                            $regex: text,
                            $options: "i",
                        }
                    }
                }
            ] : [];

            let base_filter = [
                {
                    $match: match
                },
                lookup_storage_image,
                unwind_storage_image,
                ...filter_text,
            ];

            let filter = [
                ...base_filter,
                {
                    $sort: {
                        created_at: -1,
                    }
                },
                {
                    $skip: page_size * (page_index - 1)
                },
                {
                    $limit: page_size
                },
                {
                    $project: {
                        _id: 1,
                        image: 1,
                        storage_image_id: 1,
                        created_at: 1,
                        storage_image: {
                            _id: "$storage_image._id",
                            name: "$storage_image.name",
                        },
                    }
                },
            ]

            let filter_count = base_filter;
            let data = await this.mainService.getAllItems(filter, filter_count, page_index, page_size);

            return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Delete('detail/:id')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async remove(@Req() req: IRequest, @Res() res: Response) {
        try {
            let id = req.params.id;

            let storageImageDetail = await this.mainService.getOneById(id);

            if (storageImageDetail) {
                await this.mainService.remove(id);
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Ảnh không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}
