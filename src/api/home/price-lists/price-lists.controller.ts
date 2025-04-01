import { Controller, Delete, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { CONST, ENUM_STATUS, DATABASE_NAME, ROLE } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { PriceListsService } from './price-lists.service';
import { ProductsService } from './../products/products.service';
import { PriceListDetailService } from '../price-list-detail/price-list-detail.service';
import { PartnersService } from '../partners/partners.service';
import { UsersService } from '../users/users.service';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';
import { ClassifyService } from './../classify/classify.service';
import { Types } from 'mongoose';

const properties = [
    "note",
    'status'
];

@Controller('home/v1')
export class PriceListsController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly productsService: ProductsService,
        private readonly priceListsService: PriceListsService,
        private readonly usersService: UsersService,
        private readonly priceListDetailService: PriceListDetailService,
        private readonly classifyService: ClassifyService,
        private readonly partnersService: PartnersService,

    ) { }
    @UseGuards(PoliciesGuard)

    @Post('partnet/:partner_id/price-list')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let error: any, result: any;
            let partner = await this.priceListsService.getOne({ partner_id: req.params.partner_id, status: ENUM_STATUS.ACTIVE });
            if (partner) {
                return Api_Respone(res, 400, {}, "Đối tác này hiện đã có bảng báo giá rồi");
            } else {

                let entity = {
                    partner_id: req.params.partner_id,
                    note: req.body.note,
                    created_by: req.userId,
                };

                let price_list = await this.priceListsService.insert(entity);
                let { lists } = req.body;
            let arrayData = [];
            for (let category of lists) {
                for (let product of category.products) {

                    let product_item = await this.productsService.getOneById(product.product_id);

                    for (let classify of product.classify_ids) {

                        let classify_item = await this.classifyService.getOneById(classify.id);

                        let data = {
                            price_list_id: price_list._id,
                            category_id: product_item?.category_id,
                            product_id: product_item?._id,
                            classify_id: classify_item._id,
                            price: classify?.price
                        }
                        arrayData.push(data);
                    }
                }
            };

                await this.priceListDetailService.insertMany(arrayData);

                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            }
        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    };
    @UseGuards(PoliciesGuard)
    @Get('price-list')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async getAll(@Req() req: IRequest, @Res() res: Response) {
        try {

            let filter = [
                {
                    $match: {
                        // partner_id: req.params.partner_id ? new Types.ObjectId(req.params.partner_id) : null,
                        status: req.query.status ? req.query.status : { $ne: ENUM_STATUS.INACTIVE },
                    }
                },
                {
                    $sort: {
                        created_at: -1,
                    }
                },
                {
                    $lookup: {
                        from: DATABASE_NAME.PARTNER,
                        localField: 'partner_id',
                        foreignField: '_id',
                        as: 'partner',
                    }
                },
                {
                    $unwind: {
                        path: "$partner",
                        preserveNullAndEmptyArrays: true
                    },
                },
                {
                    $lookup: {
                        from: DATABASE_NAME.USERS,
                        localField: 'created_by',
                        foreignField: '_id',
                        as: 'user',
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
                        last_updated_at: 1,
                        created_at: 1,
                        note: 1,
                        created_by: 1,
                        partner: {
                            _id: 1,
                            address:1,
                            phone: 1,
                            name: 1,
                        },
                        user: {
                            _id: 1,
                            fullname: 1,
                            username: 1
                        }
                    }
                },
            ]

            let lists = await this.priceListsService.getFilters(filter);


            return Api_Respone(res, 200, lists, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @UseGuards(PoliciesGuard)
    @Get('partner/:partner_id/price-list-detail')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async getDetail(@Req() req: IRequest, @Res() res: Response) {
        try {

            let partner = await this.partnersService.getOne({_id: req.params.partner_id, status: ENUM_STATUS.ACTIVE});

            if(!partner)   {
                return Api_Respone(res, 400, {}, "Đối tác không tồn tại");
            };
            let priceList = await this.priceListsService.getOne({partner_id: req.params.partner_id, status: ENUM_STATUS.ACTIVE});

            if(!priceList)   {
                return Api_Respone(res, 400, {}, "Đối tác này chưa có bảng giá");
            };
            let user = await this.usersService.getOneById(priceList?.created_by);

            let filter = [
                            {
                                $match: {
                                    price_list_id: new Types.ObjectId(priceList?._id),
                                    category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id?.toString()) : { $ne: null },
                                    product_id: req.query.product_id ? new Types.ObjectId(req.query.product_id?.toString()) : { $ne: null },
                                }
                            },
                            {
                                 $sort: { 
                                    price: -1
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
                                $lookup: {
                                    from: DATABASE_NAME.PRODUCT,
                                    localField: 'product_id',
                                    foreignField: '_id',
                                    as: 'product',
                                    pipeline: [  // Lọc chỉ lấy product có status là "active"
                                        { $match: { status: ENUM_STATUS.ACTIVE } }
                                    ]
                                }
                            },
            
                            {
                                $unwind: {
                                    path: "$product",
                                    // preserveNullAndEmptyArrays: true
                                },
                            },
                            {
                                $lookup: {
                                    from: DATABASE_NAME.CLASSIFY,
                                    localField: 'classify_id',
                                    foreignField: '_id',
                                    as: 'classify',
                                }
                            },
                            {
                                $unwind: {
                                    path: "$classify",
                                    preserveNullAndEmptyArrays: true
                                },
                            },
                            
                            {
                                $project: {
                                    _id: 1,
                                    category_id: { $toString: "$category._id" },
                                    category_name: "$category.name",
                                    product_id: { $toString: "$product._id" },
                                    product_name: "$product.name",
                                    image: "$product.image",
                                    classify_id: { $toString: "$classify._id" },
                                    classify_order: "$classify.order_number",
                                    classify_name: { $toString: "$classify.name" },
                                    price: 1,
            
                                }
                            },
                            // {
                            //     $sort: {
                            //         product_name: -1,
                            //     }
                            // },
                        ];
            
                        let lists = await this.priceListDetailService.getFilters(filter);
                        let resultMap = new Map();
            
                        for (const item of lists) {
                            let category = resultMap.get(item.category_id);
                            if (!category) {
                                category = {
                                    category_id: item.category_id,
                                    category_name: item.category_name,
                                    products: new Map() // Dùng Map để quản lý products
                                };
                                resultMap.set(item.category_id, category);
                            }
            
                            let product = category.products.get(item.product_id);
                            if (!product) {
                                product = {
                                    product_id: item.product_id,
                                    product_name: item.product_name,
                                    image: item.image,
                                    classify_ids: [] // Đổi tên từ classifys -> classify_ids
                                };
                                category.products.set(item.product_id, product);
                            }
            
                            // Thêm classify vào product nếu chưa tồn tại
                            if (!product.classify_ids.some(c => c.id === item.classify_id)) {
                                product.classify_ids.push({
                                    id: item.classify_id,
                                    order_number: item.classify_order,
                                    price: item.price,
                                    name: item.classify_name
                                });
                            }
                        }
            
                        // Chuyển Map về Array
                        let result = Array.from(resultMap.values()).map(category => ({
                            ...category,
                            products: Array.from(category.products.values()).map((product: any) => ({
                                ...product,
                                classify_ids: product.classify_ids.sort((a, b) => a.order_number - b.order_number) // Sắp xếp theo order_number
                            }))
                        }));
            return Api_Respone(res, 200, {
                lists:result,
                partner,
                user:{
                    fullname:user?.fullname,
                    id:user?._id,
                    phone:user?.phone
                },
                note:priceList?.note,
                last_updated_at:priceList?.last_updated_at,
                created_at:priceList?.created_at 
            }, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    };
    @Get('partner/:partner_id/price-list-detail-client')
    async getDetailClient(@Req() req: IRequest, @Res() res: Response) {
        try {

            let partner = await this.partnersService.getOne({id: req.params.partner_id, status: ENUM_STATUS.ACTIVE});

            if(!partner)   {
                return Api_Respone(res, 400, {}, "Đối tác này chưa có bảng giá");
            };
            let priceList = await this.priceListsService.getOne({partner_id: partner?._id, status: ENUM_STATUS.ACTIVE});
            
            let user = await this.usersService.getOneById(priceList?.created_by);

            let filter = [
                {
                    $match: {
                        price_list_id: new Types.ObjectId(priceList?._id),
                        category_id: req.query.category_id ? new Types.ObjectId(req.query.category_id?.toString()) : { $ne: null },
                        product_id: req.query.product_id ? new Types.ObjectId(req.query.product_id?.toString()) : { $ne: null },
                    }
                },
                {
                     $sort: { 
                        price: -1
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
                    $lookup: {
                        from: DATABASE_NAME.PRODUCT,
                        localField: 'product_id',
                        foreignField: '_id',
                        as: 'product',
                        pipeline: [  // Lọc chỉ lấy product có status là "active"
                            { $match: { status: ENUM_STATUS.ACTIVE } }
                        ]
                    }
                },

                {
                    $unwind: {
                        path: "$product",
                        // preserveNullAndEmptyArrays: true
                    },
                },
                {
                    $lookup: {
                        from: DATABASE_NAME.CLASSIFY,
                        localField: 'classify_id',
                        foreignField: '_id',
                        as: 'classify',
                    }
                },
                {
                    $unwind: {
                        path: "$classify",
                        preserveNullAndEmptyArrays: true
                    },
                },
                {
                    $project: {
                        _id: 1,
                        category_id: { $toString: "$category._id" },
                        category_name: "$category.name",
                        product_id: { $toString: "$product._id" },
                        product_name: "$product.name",
                        image: "$product.image",
                        classify_id: { $toString: "$classify._id" },
                        classify_order: "$classify.order_number",
                        classify_name: { $toString: "$classify.name" },
                        price: 1,

                    }
                },
            ];

            let lists = await this.priceListDetailService.getFilters(filter);
            let resultMap = new Map();

            for (const item of lists) {
                let category = resultMap.get(item.category_id);
                if (!category) {
                    category = {
                        category_id: item.category_id,
                        category_name: item.category_name,
                        products: new Map() // Dùng Map để quản lý products
                    };
                    resultMap.set(item.category_id, category);
                }

                let product = category.products.get(item.product_id);
                if (!product) {
                    product = {
                        product_id: item.product_id,
                        product_name: item.product_name,
                        image: item.image,
                        classify_ids: [] // Đổi tên từ classifys -> classify_ids
                    };
                    category.products.set(item.product_id, product);
                }

                // Thêm classify vào product nếu chưa tồn tại
                if (!product.classify_ids.some(c => c.id === item.classify_id)) {
                    product.classify_ids.push({
                        id: item.classify_id,
                        order_number: item.classify_order,
                        price: item.price,
                        name: item.classify_name
                    });
                }
            }

            // Chuyển Map về Array
            let result = Array.from(resultMap.values()).map(category => ({
                ...category,
                products: Array.from(category.products.values()).map((product: any) => ({
                    ...product,
                    classify_ids: product.classify_ids.sort((a, b) => a.order_number - b.order_number) // Sắp xếp theo order_number
                }))
            }));
            return Api_Respone(res, 200, {lists:result, user:{
                phone:user?.phone
            },note:priceList?.note,last_updated_at:priceList?.last_updated_at,created_at:priceList?.created_at,partner }, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    };
    @UseGuards(PoliciesGuard)
    @Put("partner/:partner_id/price-list-detail")
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async update(@Req() req: IRequest, @Res() res: Response) {
        try {

            let partner_id = req.params.partner_id;

            let priceList = await this.priceListsService.getOne({ partner_id: partner_id, status: ENUM_STATUS.ACTIVE });

            if (priceList) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);
                entity.last_updated_at = new Date();
                entity.updated_by = req.userId;

                await this.priceListsService.update(priceList?._id, entity);
                await this.priceListDetailService.removeMany({price_list_id:priceList?._id});
                let { lists } = req.body;
                let arrayData = [];
                for (let category of lists) {
                    for (let product of category.products) {
    
                        let product_item = await this.productsService.getOneById(product.product_id);
    
                        for (let classify of product.classify_ids) {
    
                            let classify_item = await this.classifyService.getOneById(classify.id);
    
                            let data = {
                                price_list_id: priceList?._id,
                                category_id: product_item?.category_id,
                                product_id: product_item?._id,
                                classify_id: classify_item._id,
                                price: classify?.price
                            }
                            arrayData.push(data);
                        }
                    }
                };    
                await this.priceListDetailService.insertMany(arrayData);

                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Bảng giá không tồn tại");
            }

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    };
    @UseGuards(PoliciesGuard)
    @Delete('partner/:partner_id/price-list')
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async remove(@Req() req: IRequest, @Res() res: Response) {
        try {
            let partner_id = req.params.partner_id;

            let priceList = await this.priceListsService.getOne({ partner_id: partner_id, status: ENUM_STATUS.ACTIVE });

            if (priceList) {
                let status = priceList.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.priceListsService.update(priceList?._id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Báo giá không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}