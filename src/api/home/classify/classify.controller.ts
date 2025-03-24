import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import to from 'await-to-js';
import { Response } from 'express';
import { CONST, ENUM_STATUS, DATABASE_NAME, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { ClassifyService } from './classify.service';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';

const properties = [
    "name",
    'order_number',
];
@UseGuards(PoliciesGuard)
@Controller('home/v1/classify')
export class ClassifyController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly classifyService: ClassifyService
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
                let classify = await this.classifyService.insert(req.body);
                return Api_Respone(res, 200, classify, CONST.MESSAGE.SUCCESS);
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
                        order_number: 1,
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
                        name: 1,
                        order_number: 1,
                        created_at: 1,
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
            let data = await this.classifyService.getAllItems(filter, filter_count, page_index, page_size);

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
                    $sort: {
                        created_at: -1,
                    }
                },
                {
                    $project: {
                        _id: 1,
                        name: 1,
                        order_number: 1,
                        created_at: 1,
                        status: 1,
                    }
                },
            ]

            let data = await this.classifyService.getFilters(filter);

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

            let classify = await this.classifyService.getOneById(id);

            if (classify) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);

                let new_classify = await this.classifyService.update(id, entity);

                return Api_Respone(res, 200, new_classify, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Phân loại sản phẩm không tồn tại");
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

            let classify = await this.classifyService.getOneById(id);

            if (classify) {
                let status = classify.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.classifyService.update(id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Phân loại sản phẩm không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}
