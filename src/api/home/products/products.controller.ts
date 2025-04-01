import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import to from 'await-to-js';
import { CONST, DATABASE_NAME, ENUM_STATUS, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { ProductsService } from './products.service';
import { Types } from 'mongoose';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';

const properties = [
    "name",
    "category_id",
    'image',
    'status'
];
@UseGuards(PoliciesGuard)
@Controller('home/v1/product')
export class ProductsController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly productsService: ProductsService
    ) { }

    @Post()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })

    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let error: any, result: any;

            [error, result] = await to(this.validateInputService.validateInput(req.body, properties, []));

            if (error) {
                return Api_Respone(res, 400, {}, error);
            }
            else {

                let product = await this.productsService.insert(req.body);

                let filter = [
                    {
                        $match:{
                            _id: new Types.ObjectId(product?.id)
                        }
                    },
                    {
                        $lookup: {
                            from: DATABASE_NAME.CATEGORY,
                            localField: 'category_id',
                            foreignField: '_id',
                            as: 'category',
                        }
                    },
                    {
                        $unwind: {
                            path: "$category",
                            preserveNullAndEmptyArrays: true
                        },
                    },
                    {
                        $project: {
                            _id: 1,
                            name: 1,
                            created_at: 1,
                            status: 1,
                            image:1,
                            category: {
                                _id:1,
                                name:1
                            }
                        }
                    },
                ];

                let new_product = await this.productsService.getOneFilters(filter);
                return Api_Respone(res, 200, new_product, CONST.MESSAGE.SUCCESS);
            }
        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
    @Get()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN,ROLE.USER] })
    async getAll(@Req() req: IRequest, @Res() res: Response) {
        try {

            let text = req.query.text ? req.query.text : null;

            let page_index: number = Number(req.query.page_index) ? Number(req.query.page_index) : 1;
            let page_size: number = Number(req.query.page_size) ? Number(req.query.page_size) : 10;

            let filter = [
                {
                    $match:
                        text ? {
                            $text: {
                                $search: `\"${text}\"`,
                            },
                            category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
                {
                    $sort: {
                        name:1,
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
                    $lookup: {
                        from: DATABASE_NAME.CATEGORY,
                        localField: 'category_id',
                        foreignField: '_id',
                        as: 'category',
                    }
                },
                {
                    $unwind: {
                        path: "$category",
                        preserveNullAndEmptyArrays: true
                    },
                },
                {
                    $project: {
                        _id: 1,
                        name: 1,
                        created_at: 1,
                        status: 1,
                        image:1,
                        category: {
                            _id:1,
                            name:1
                        }
                    }
                },
            ]

            let filter_count = [
                {
                    $match:
                        text ? {
                            $text: {
                                $search: `\"${text}\"`,
                            },
                            category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
            ];
            let data = await this.productsService.getAllItems(filter, filter_count, page_index, page_size);

            return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Get('without/pagination')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN,ROLE.USER] })
    async getAllWithOutPagination(@Req() req: IRequest, @Res() res: Response) {
        try {

            let text = req.query.text ? req.query.text : null;

            let filter = [
                {
                    $match:
                        text ? {
                            $text: {
                                $search: `\"${text}\"`,
                            },
                            category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id.toString()) : { $ne: null },
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
                {
                    $sort: {
                        created_at: -1,
                    }
                },
                {
                    $project: {
                        _id: 1,
                        name: 1,
                        image:1
                    }
                },
            ];

            let data = await this.productsService.getFilters(filter);

            return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Put(":id")
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async update(@Req() req: IRequest, @Res() res: Response) {
        try {

            let id = req.params.id;

            let product = await this.productsService.getOneById(id);

            if (product) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);

                await this.productsService.update(id, entity);

                let filter = [
                    {
                        $match:{
                            _id: new Types.ObjectId(id)
                        }
                    },
                    {
                        $lookup: {
                            from: DATABASE_NAME.CATEGORY,
                            localField: 'category_id',
                            foreignField: '_id',
                            as: 'category',
                        }
                    },
                    {
                        $unwind: {
                            path: "$category",
                            preserveNullAndEmptyArrays: true
                        },
                    },
                    {
                        $project: {
                            _id: 1,
                            name: 1,
                            created_at: 1,
                            status: 1,
                            image:1,
                            category: {
                                _id:1,
                                name:1
                            }
                        }
                    },
                ];

                let new_product = await this.productsService.getOneFilters(filter);

                return Api_Respone(res, 200, new_product, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Sản phẩm không tồn tại");
            }

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Delete(':id')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async remove(@Req() req: IRequest, @Res() res: Response) {
        try {
            let id = req.params.id;

            let category = await this.productsService.getOneById(id);

            if (category) {
                let status = category.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.productsService.update(id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Sản phẩm không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}
