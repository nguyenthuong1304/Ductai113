import { Controller, Get, Post, Put, Req, Res, UseGuards } from '@nestjs/common';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { ProductsService } from '../products/products.service';
import { Response } from 'express';
import { UsersService } from '../users/users.service';
import { TotalQuoteService } from './total-quote.service';
import { PoliciesGuard } from 'src/api/authentication/casl/policiesGuard';
import { CheckPolicies } from 'src/api/authentication/casl/checkPolicies.decorator';
import { ROLE, CONST, DATABASE_NAME, ENUM_STATUS } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { Api_Respone } from 'src/utils/api_response';
import { ClassifyService } from '../classify/classify.service';
import { Types } from 'mongoose';

@UseGuards(PoliciesGuard)
@Controller('home/v1/total-quote')
export class TotalQuoteController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly productsService: ProductsService,
        private readonly classifyService: ClassifyService,
        private readonly mainService: TotalQuoteService,
    ) { }
    @Post()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN] })
    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let { lists } = req.body;
            let arrayData = [];
            for (let category of lists) {
                for (let product of category.products) {

                    let product_item = await this.productsService.getOneById(product.product_id);

                    for (let classify of product.classify_ids) {

                        let classify_item = await this.classifyService.getOneById(classify.id);

                        let data = {
                            category_id: product_item?.category_id,
                            product_id: product_item?._id,
                            classify_id: classify_item._id,
                            price: classify?.price
                        }
                        arrayData.push(data);
                    }
                }
            };
            await this.mainService.removeMany({});

            await this.mainService.insertMany(arrayData);
            return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);

        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    };
    @Get()
    @CheckPolicies({ roles: [ROLE.SUPER_ADMIN, ROLE.USER] })
    async getAll(@Req() req: IRequest, @Res() res: Response) {
        try {

            let filter = [
                {
                    $match: {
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
                //         product_name: 1,
                //     }
                // },
            ];

            let lists = await this.mainService.getFilters(filter);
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
            return Api_Respone(res, 200, { lists: result, note: "" }, CONST.MESSAGE.SUCCESS);

        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    };
}
