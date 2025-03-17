import { Controller, Delete, Get, Post, Put, Req, Res } from '@nestjs/common';
import to from 'await-to-js';
import { Response } from 'express';
import { CONST, ENUM_STATUS, DATABASE_NAME } from 'src/constants';
import { IRequest } from 'src/interfaces';
import { ValidateInputService } from 'src/shared/validate-input/validate-input.service';
import { Api_Respone } from 'src/utils/api_response';
import { PriceListsService } from './price-lists.service';
import { ClassifyService } from '../classify/classify.service';
import { ProductsService } from './../products/products.service';
import { Types } from 'mongoose';

const properties = [
    "name",
    "classify_id",
    "price"
];

@Controller('home/v1/')
export class PriceListsController {
    constructor(
        private readonly validateInputService: ValidateInputService,
        private readonly classifyService: ClassifyService,
        private readonly productsService: ProductsService,

        private readonly priceListsService: PriceListsService
    ) { }

    @Post('partnet/:partner_id/price-list')
    async create(@Req() req: IRequest, @Res() res: Response) {
        try {

            let error: any, result: any;

            [error, result] = await to(this.validateInputService.validateInput(req.body, properties, []));

            if (error) {
                return Api_Respone(res, 400, {}, error);
            }
            else {
                let partner = await this.priceListsService.getOne({ partner_id: req.params.partner_id, status: ENUM_STATUS.ACTIVE });
                if (partner) {
                    return Api_Respone(res, 400, {}, "Đối tác này hiện đã có bảng báo giá rồi");
                } else {
                    let classify = await this.classifyService.getOneById(req.body.classify_id);
                    if (classify) {
                        let product = await this.productsService.getOneById(classify.product_id);

                        let entity = {
                            name: req.body.name,
                            partner_id: req.params.partner_id,
                            product_id: product._id,
                            category_id: product.category_id,
                            classify_id: req.body.classify_id,
                            price: req.body.price,
                            created_by: req.userId,
                        };

                        await this.priceListsService.insert(entity);
                        return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
                    } else {
                        return Api_Respone(res, 400, {}, "Phân loại không tồn tại");
                    }
                }
            }
        }
        catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
    @Get('partnet/:partner_id/price-list')
    async getAll(@Req() req: IRequest, @Res() res: Response) {
        try {

            let filter = [
                {
                    $match: {
                        partner_id: req.params.partner_id ? new Types.ObjectId(req.params.partner_id) : null,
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
                    }
                },
                {
                    $unwind: {
                        path: "$product",
                        preserveNullAndEmptyArrays: true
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
                        name: 1,
                        price: 1,
                        created_at: 1,
                        status: 1,
                        category_id: "$category._id",
                        category_name: "$category.name",
                        product_id: "$product._id",
                        product_name: "$product.name",
                        classify_id: "$classify._id",
                        classify_name: "$classify.name",
                        order_number: "$classify.order_number",
                    }
                },
            ]

            let lists = await this.priceListsService.getFilters(filter);

            const result = lists.reduce((acc, item) => {
                let category = acc.find(c => c?.category_id === item?.category_id);
                if (!category) {
                    category = {
                        category_id: item.category_id,
                        category_name: item.category_name,
                        products: []
                    };
                    acc.push(category);
                }

                if (item?.product_id) { // Kiểm tra nếu có `product_id`
                    let product = category?.products?.find(p => p.product_id === item.product_id);
                    if (!product) {
                        product = {
                            product_id: item?.product_id,
                            product_name: item?.product_name,
                            classifications: []
                        };
                        category?.products.push(product);
                    }

                    // Thêm classification vào sản phẩm
                    product?.classifications.push({
                        classify_id: item?.classify_id,
                        classify_name: item?.classify_name,
                        order_number: item?.order_number, // Thêm order_number vào
                        price: item?.price
                    });

                    // Sắp xếp classifications theo order_number
                    product.classifications.sort((a, b) => (a?.order_number || 0) - (b?.order_number || 0));

                } else { // Trường hợp không có `product_id`
                    let existingProduct = category.products.find(p => p.product_id === null);
                    if (!existingProduct) {
                        existingProduct = {
                            product_id: null,
                            product_name: null,
                            classifications: []
                        };
                        category.products.push(existingProduct);
                    }

                    existingProduct.classifications.push({
                        classify_id: item?.classify_id,
                        classify_name: item?.classify_name,
                        order_number: item?.order_number, // Thêm order_number vào
                        price: item?.price
                    });

                    // Sắp xếp classifications theo order_number
                    existingProduct.classifications.sort((a, b) => (a?.order_number || 0) - (b?.order_number || 0));
                }

                return acc;
            }, []);

            return Api_Respone(res, 200, result, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }

    @Get('partnet/:partner_id/price-list/detail')
    async getDetail(@Req() req: IRequest, @Res() res: Response) {
        try {

            let filter = [
                {
                    $match: {
                        partner_id: req.params.partner_id ? new Types.ObjectId(req.params.partner_id) : null,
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
                    }
                },
                {
                    $unwind: {
                        path: "$product",
                        preserveNullAndEmptyArrays: true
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
                        name: 1,
                        price: 1,
                        created_at: 1,
                        status: 1,
                        category_id: "$category._id",
                        category_name: "$category.name",
                        product_id: "$product._id",
                        product_name: "$product.name",
                        classify_id: "$classify._id",
                        classify_name: "$classify.name",
                        order_number: "$classify.order_number",
                    }
                },
            ]

            let lists = await this.priceListsService.getFilters(filter);

            const result = lists.reduce((acc, item) => {
                let category = acc.find(c => c?.category_id === item?.category_id);
                if (!category) {
                    category = {
                        category_id: item.category_id,
                        category_name: item.category_name,
                        products: []
                    };
                    acc.push(category);
                }

                if (item?.product_id) { // Kiểm tra nếu có `product_id`
                    let product = category?.products?.find(p => p.product_id === item.product_id);
                    if (!product) {
                        product = {
                            product_id: item?.product_id,
                            product_name: item?.product_name,
                            classifications: []
                        };
                        category?.products.push(product);
                    }

                    // Thêm classification vào sản phẩm
                    product?.classifications.push({
                        classify_id: item?.classify_id,
                        classify_name: item?.classify_name,
                        order_number: item?.order_number, // Thêm order_number vào
                        price: item?.price
                    });

                    // Sắp xếp classifications theo order_number
                    product.classifications.sort((a, b) => (a?.order_number || 0) - (b?.order_number || 0));

                } else { // Trường hợp không có `product_id`
                    let existingProduct = category.products.find(p => p.product_id === null);
                    if (!existingProduct) {
                        existingProduct = {
                            product_id: null,
                            product_name: null,
                            classifications: []
                        };
                        category.products.push(existingProduct);
                    }

                    existingProduct.classifications.push({
                        classify_id: item?.classify_id,
                        classify_name: item?.classify_name,
                        order_number: item?.order_number, // Thêm order_number vào
                        price: item?.price
                    });

                    // Sắp xếp classifications theo order_number
                    existingProduct.classifications.sort((a, b) => (a?.order_number || 0) - (b?.order_number || 0));
                }

                return acc;
            }, []);

            return Api_Respone(res, 200, result, CONST.MESSAGE.SUCCESS);

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Put("partnet/:partner_id/price-list")
    async update(@Req() req: IRequest, @Res() res: Response) {
        try {

            let id = req.params.id;

            let category = await this.priceListsService.getOneById(id);

            if (category) {

                let entity: any = this.validateInputService.buildObjectUpdate(req.body, properties, []);

                await this.priceListsService.update(id, entity);

                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Sản phẩm không tồn tại");
            }

        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR)
        }
    }
    @Delete('partnet/:partner_id/price-list')
    async remove(@Req() req: IRequest, @Res() res: Response) {
        try {
            let id = req.params.id;

            let category = await this.priceListsService.getOneById(id);

            if (category) {
                let status = category.status == ENUM_STATUS.ACTIVE ? ENUM_STATUS.INACTIVE : ENUM_STATUS.ACTIVE;
                await this.priceListsService.update(id, { status });
                return Api_Respone(res, 200, {}, CONST.MESSAGE.SUCCESS);
            } else {
                return Api_Respone(res, 400, {}, "Sản phẩm không tồn tại");
            };
        } catch (error) {
            return Api_Respone(res, 500, {}, CONST.MESSAGE.ERROR);
        }
    }
}
