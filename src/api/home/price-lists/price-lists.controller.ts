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
                let insertData = [];

                for (let list of req?.body?.lists || []) {
                    for(let category of list?.products || []){
                        let product = await this.productsService.getOneById(category.product_id);
                            let entity = {
                                price_list_id: price_list._id,
                                product_id: product._id,
                                category_id: product.category_id,
                                classify_ids: category.classify_ids,
                        };
                        insertData.push(entity);
                    }
                }
                await this.priceListDetailService.insertMany(insertData);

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
                        price_list_id: priceList._id,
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
                        localField: 'classify_ids.id',
                        foreignField: '_id',
                        as: 'classify',
                    }
                },
                {
                    $project: {
                        _id: 1,
                        category_id: { $toString: "$category._id" },
                        category_name: "$category.name",
                        product_id: { $toString: "$product._id" },
                        product_name: "$product.name",
                        image: "$product.image",
                        classify: 1,
                        classify_ids:1
                    }
                },
            ]

            let lists:any = await this.priceListDetailService.getFilters(filter);
            let mergedData = lists?.map(item => {
                const priceMap = new Map(item.classify_ids?.map(c => [c.id?.toString(), c.price]));

                return {
                    ...item,
                    classify: item.classify.map(c => ({
                        ...c,
                        price: priceMap.get(c._id?.toString()) ?? 0 // Nếu không có giá, mặc định là 0
                    }))
                };
            });
            let new_lists = mergedData.map(({ classify_ids, ...rest }) => rest);

            // Hàm để tạo danh sách classify chuẩn cho mỗi category
            function createStandardClassifyForCategory(data) {
                const categoryClassifyMap = new Map();

                // Lặp qua từng sản phẩm để xây dựng danh sách classify chuẩn
                data.forEach((product) => {
                    const categoryId = product.category_id?.toString();
                    if (!categoryClassifyMap.has(categoryId)) {
                        categoryClassifyMap.set(categoryId, new Map());
                    }

                    const classifyMap = categoryClassifyMap.get(categoryId);
                    product.classify.forEach((classifyItem) => {
                        if (!classifyMap.has(classifyItem._id?.toString())) {
                            classifyMap.set(classifyItem._id?.toString(), { ...classifyItem });
                        }
                    });
                });

                // Chuyển đổi Map thành mảng classify chuẩn và sắp xếp theo order_number
                const standardClassify = {};
                categoryClassifyMap.forEach((classifyMap, categoryId) => {
                    const classifyArray = Array.from(classifyMap.values()).sort(
                        (a: any, b: any) => a.order_number - b.order_number
                    );
                    standardClassify[categoryId] = classifyArray;
                });

                return standardClassify;
            }

            // Hàm để nhóm sản phẩm theo category và cập nhật classify
            function groupProductsByCategory(data, standardClassify) {
                const categoryMap = new Map();

                data.forEach((product) => {
                    const categoryId = product.category_id?.toString();
                    if (!categoryMap.has(categoryId)) {
                        categoryMap.set(categoryId, {
                            category_id: categoryId,
                            category_name: product.category_name,
                            products: [],
                        });
                    }

                    const category = categoryMap.get(categoryId);
                    const standardClassifyList = standardClassify[categoryId] || [];

                    // Tạo một Map để lưu trữ classify hiện tại của sản phẩm
                    const currentClassifyMap = new Map();
                    product.classify.forEach((classifyItem) => {
                        currentClassifyMap.set(classifyItem._id.toString(), classifyItem);
                    });

                    // Cập nhật danh sách classify của sản phẩm
                    const updatedClassify = standardClassifyList.map((standardItem) => {
                        if (currentClassifyMap.has(standardItem._id?.toString())) {
                            // Nếu classify đã tồn tại, giữ nguyên giá trị hiện tại
                            return currentClassifyMap.get(standardItem._id?.toString());
                        } else {
                            // Nếu classify thiếu, bổ sung với price: 0
                            return { ...standardItem, price: 0 };
                        }
                    });

                    // Thêm sản phẩm vào category
                    category.products.push({
                        ...product,
                        classify: updatedClassify,
                    });
                });

                // Chuyển đổi Map thành mảng kết quả
                return Array.from(categoryMap.values());
            }


            const standardClassify = createStandardClassifyForCategory(new_lists);
            const updatedData = groupProductsByCategory(new_lists, standardClassify);
            const transformedData = updatedData.map(category => ({
                ...category,
                products: category.products.map(product => ({
                    ...product,
                    classify_ids: product.classify.map(cls => ({
                        id: cls._id,
                        price: cls.price,
                        name: cls.name,
                        order_number: cls.order_number
                    })),
                    classify: undefined // Loại bỏ trường classify
                }))
            }));
            return Api_Respone(res, 200, {
                lists:transformedData,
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
                        price_list_id: priceList._id,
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
                        localField: 'classify_ids.id',
                        foreignField: '_id',
                        as: 'classify',
                    }
                },
                {
                    $project: {
                        _id: 1,
                        category_id: { $toString: "$category._id" },
                        category_name: "$category.name",
                        product_id: { $toString: "$product._id" },
                        product_name: "$product.name",
                        image: "$product.image",
                        classify: 1,
                        classify_ids:1
                    }
                },
            ]

            let lists:any = await this.priceListDetailService.getFilters(filter);
            let mergedData = lists?.map(item => {
                const priceMap = new Map(item.classify_ids?.map(c => [c.id?.toString(), c.price]));

                return {
                    ...item,
                    classify: item.classify.map(c => ({
                        ...c,
                        price: priceMap.get(c._id?.toString()) ?? 0 // Nếu không có giá, mặc định là 0
                    }))
                };
            });
            let new_lists = mergedData.map(({ classify_ids, ...rest }) => rest);

            // Hàm để tạo danh sách classify chuẩn cho mỗi category
            function createStandardClassifyForCategory(data) {
                const categoryClassifyMap = new Map();

                // Lặp qua từng sản phẩm để xây dựng danh sách classify chuẩn
                data.forEach((product) => {
                    const categoryId = product.category_id?.toString();
                    if (!categoryClassifyMap.has(categoryId)) {
                        categoryClassifyMap.set(categoryId, new Map());
                    }

                    const classifyMap = categoryClassifyMap.get(categoryId);
                    product.classify.forEach((classifyItem) => {
                        if (!classifyMap.has(classifyItem._id?.toString())) {
                            classifyMap.set(classifyItem._id?.toString(), { ...classifyItem });
                        }
                    });
                });

                // Chuyển đổi Map thành mảng classify chuẩn và sắp xếp theo order_number
                const standardClassify = {};
                categoryClassifyMap.forEach((classifyMap, categoryId) => {
                    const classifyArray = Array.from(classifyMap.values()).sort(
                        (a: any, b: any) => a.order_number - b.order_number
                    );
                    standardClassify[categoryId] = classifyArray;
                });

                return standardClassify;
            }

            // Hàm để nhóm sản phẩm theo category và cập nhật classify
            function groupProductsByCategory(data, standardClassify) {
                const categoryMap = new Map();

                data.forEach((product) => {
                    const categoryId = product.category_id?.toString();
                    if (!categoryMap.has(categoryId)) {
                        categoryMap.set(categoryId, {
                            category_id: categoryId,
                            category_name: product.category_name,
                            products: [],
                        });
                    }

                    const category = categoryMap.get(categoryId);
                    const standardClassifyList = standardClassify[categoryId] || [];

                    // Tạo một Map để lưu trữ classify hiện tại của sản phẩm
                    const currentClassifyMap = new Map();
                    product.classify.forEach((classifyItem) => {
                        currentClassifyMap.set(classifyItem._id.toString(), classifyItem);
                    });

                    // Cập nhật danh sách classify của sản phẩm
                    const updatedClassify = standardClassifyList.map((standardItem) => {
                        if (currentClassifyMap.has(standardItem._id?.toString())) {
                            // Nếu classify đã tồn tại, giữ nguyên giá trị hiện tại
                            return currentClassifyMap.get(standardItem._id?.toString());
                        } else {
                            // Nếu classify thiếu, bổ sung với price: 0
                            return { ...standardItem, price: 0 };
                        }
                    });

                    // Thêm sản phẩm vào category
                    category.products.push({
                        ...product,
                        classify: updatedClassify,
                    });
                });

                // Chuyển đổi Map thành mảng kết quả
                return Array.from(categoryMap.values());
            }


            const standardClassify = createStandardClassifyForCategory(new_lists);
            const updatedData = groupProductsByCategory(new_lists, standardClassify);
            const transformedData = updatedData.map(category => ({
                ...category,
                products: category.products.map(product => ({
                    ...product,
                    classify_ids: product.classify.map(cls => ({
                        id: cls._id,
                        price: cls.price,
                        name: cls.name,
                        order_number: cls.order_number
                    })),
                    classify: undefined // Loại bỏ trường classify
                }))
            }));
            return Api_Respone(res, 200, {lists:transformedData, user:{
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
                let insertData = [];

                for (let list of req?.body?.lists || []) {
                    for(let category of list?.products || []){
                        let product = await this.productsService.getOneById(category.product_id);
                            let entity = {
                                price_list_id: priceList._id,
                                product_id: product._id,
                                category_id: product.category_id,
                                classify_ids: category.classify_ids,
                        };
                        insertData.push(entity);
                    }
                }
                await this.priceListDetailService.insertMany(insertData);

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