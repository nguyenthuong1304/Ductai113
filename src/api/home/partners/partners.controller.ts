import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import to from 'await-to-js';
import { CONST, ENUM_STATUS, DATABASE_NAME, ENUM_COUNTER, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { PartnersService } from './partners.service';
import { CounterService } from '../counter/counter.service';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { Types } from 'mongoose';

const properties = [
    "name",
    "phone",
    "address",
    "mst"
];
@UseGuards(PoliciesGuard)
@Controller('home/v1/partner')
export class PartnersController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly partnersService: PartnersService,
        private readonly counterService: CounterService
    ) { }

    @Post()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let error: any, result: any;

            [error, result] = await to(this.validateInputService.validateInput(req.body, properties, ["mst"]));

            if (error) {
                return Api_Respone(res, 400, {}, error);
            }
            else {
                let counter = await this.counterService.getNextCounter(ENUM_COUNTER.PARTNER);
                req.body.id = counter;
                req.body.created_by = req.userId;
                let partner = await this.partnersService.insert(req.body);
                return Api_Respone(res, 200, partner, CONST.MESSAGE.SUCCESS);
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
                            created_by: req.group == ROLE.SUPER_ADMIN ? {$ne:null}: new Types.ObjectId(req.userId),
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                created_by: req.group == ROLE.SUPER_ADMIN ? {$ne:null}: new Types.ObjectId(req.userId),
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
                        from: DATABASE_NAME.PRICE_LIST,   // Bảng Product
                        localField: "_id",
                        foreignField: "partner_id",
                        as: "partners",
                        pipeline: [  // Lọc chỉ lấy product có status là "active"
                            { $match: { status: ENUM_STATUS.ACTIVE } }
                        ]
                    }
                },
                {
                    $lookup: {
                        from: DATABASE_NAME.USERS,   // Bảng Product
                        localField: "created_by",
                        foreignField: "_id",
                        as: "user",
                    }
                },
                {
                    $unwind: {
                        path: "$user",
                        preserveNullAndEmptyArrays: true
                    },
                },
                {
                    $project: {
                        _id: 1,
                        id: 1,
                        name: 1,
                        created_at: 1,
                        status: 1,
                        phone: 1,
                        mst:1,
                        address: 1,
                        user:{
                            _id:1,
                            fullname:1,
                        },
                        price_list_count: { $size: "$partners" }, // Đếm số lượng sản phẩm active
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
                            created_by: req.group == ROLE.SUPER_ADMIN ? {$ne:null}: new Types.ObjectId(req.userId),
                            status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                        } :
                            {
                                created_by: req.group == ROLE.SUPER_ADMIN ? {$ne:null}: new Types.ObjectId(req.userId),
                                status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                            }
                },
            ];
            let data = await this.partnersService.getAllItems(filter, filter_count, page_index, page_size);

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

            let partner = await this.partnersService.getOneById(id);

            if (partner) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);

                let new_partner = await this.partnersService.update(id, entity);

                return Api_Respone(res, 200, new_partner, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Đối tác không tồn tại");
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

            let category = await this.partnersService.getOneById(id);

            if (category) {
                let status = category.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.partnersService.update(id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Đối tác không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}
