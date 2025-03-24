import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import to from 'await-to-js';
import { ENUM_STATUS, CONST, DATABASE_NAME, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { CategoryService } from './category.service';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';

const properties = [
    "name"
];
@UseGuards(PoliciesGuard)
@Controller('home/v1/category')
export class CategoryController {

    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly categoryService: CategoryService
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

                let category = await this.categoryService.insert(req.body);
                return Api_Respone(res, 200, category, CONST.MESSAGE.SUCCESS);
            }
        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
    @Get()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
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
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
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
                    $lookup: {
                      from: DATABASE_NAME.PRODUCT,   // Bảng Product
                      localField: "_id",  
                      foreignField: "category_id",
                      as: "products",
                      pipeline: [  // Lọc chỉ lấy product có status là "active"
                        { $match: { status: ENUM_STATUS.ACTIVE } }
                      ]
                    }
                },
                {
                    $project: {
                        _id: 1,
                        name: 1,
                        created_at: 1,
                        product_count: { $size: "$products" }, // Đếm số lượng sản phẩm active
                        status: 1,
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
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
            ];
            let data = await this.categoryService.getAllItems(filter, filter_count, page_index, page_size);

            return Api_Respone(res, 200, data, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Get('without/pagination')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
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
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
                {
                    $lookup: {
                      from: DATABASE_NAME.PRODUCT,   // Bảng Product
                      localField: "_id",  
                      foreignField: "category_id",
                      as: "products",
                      pipeline: [  // Lọc chỉ lấy product có status là "active"
                        { $match: { status: ENUM_STATUS.ACTIVE } }
                      ]
                    }
                  },
                  {
                    $project: {
                      _id: 1,
                      name: 1,
                      created_at: 1,
                      product_count: { $size: "$products" } // Đếm số lượng sản phẩm active
                    }
                  },
                {
                    $sort: {
                        created_at: -1,
                    }
                },
            ]

            let data = await this.categoryService.getFilters(filter);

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

            let category = await this.categoryService.getOneById(id);

            if (category) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);

                let new_category = await this.categoryService.update(id, entity);

                return Api_Respone(res, 200,new_category, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Danh mục không tồn tại");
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

            let category = await this.categoryService.getOneById(id);

            if (category) {
                let status = category.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.categoryService.update(id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Danh mục không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }

}
