import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { DATABASE_NAME, ENUM_STATUS } from 'src/constants';
import { IRequest } from 'src/interfaces';

const PRICE_CHANGE_WARNING_PERCENT = 30;

@Injectable()
export class AiApiService {
  constructor(
    @InjectModel(DATABASE_NAME.PRODUCT) private readonly productModel: Model<any>,
    @InjectModel(DATABASE_NAME.CATEGORY) private readonly categoryModel: Model<any>,
    @InjectModel(DATABASE_NAME.CLASSIFY) private readonly classifyModel: Model<any>,
    @InjectModel(DATABASE_NAME.PRICE_LIST) private readonly priceListModel: Model<any>,
    @InjectModel(DATABASE_NAME.PRICE_LIST_DETAIL) private readonly priceListDetailModel: Model<any>,
    @InjectModel(DATABASE_NAME.PARTNER) private readonly partnerModel: Model<any>,
    @InjectModel(DATABASE_NAME.MEDIA) private readonly mediaModel: Model<any>,
    @InjectModel(DATABASE_NAME.STORAGE_IMAGE) private readonly storageImageModel: Model<any>,
    @InjectModel(DATABASE_NAME.STORAGE_IMAGE_DETAIL) private readonly storageImageDetailModel: Model<any>,
    @InjectModel(DATABASE_NAME.AUDIT_LOG) private readonly auditLogModel: Model<any>,
    @InjectModel(DATABASE_NAME.PRICE_HISTORY) private readonly priceHistoryModel: Model<any>,
    @InjectModel(DATABASE_NAME.CHANGE_REQUEST) private readonly changeRequestModel: Model<any>,
  ) {}

  async getHealth() {
    return {
      status: 'ok',
      database: this.productModel.db.readyState === 1 ? 'connected' : 'disconnected',
      version: process.env.npm_package_version || '1.0.0',
      time: new Date().toISOString(),
    };
  }

  async getProducts(query: any) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 50);
    const match: any = this.buildProductMatch(query);
    const text = query.text || query.q;

    const pipeline: any[] = [
      { $match: match },
      ...this.productLookups(),
    ];

    if (text) {
      const regex = this.escapeRegex(text.toString());
      pipeline.push({
        $match: {
          $or: [
            { name: { $regex: regex, $options: 'i' } },
            { sku: { $regex: regex, $options: 'i' } },
            { size: { $regex: regex, $options: 'i' } },
            { net: { $regex: regex, $options: 'i' } },
            { sales_note: { $regex: regex, $options: 'i' } },
            { description_internal: { $regex: regex, $options: 'i' } },
            { 'category.name': { $regex: regex, $options: 'i' } },
            { 'aliases.alias': { $regex: regex, $options: 'i' } },
          ],
        },
      });
    }

    const itemsPipeline = [
      ...pipeline,
      { $sort: { name: 1, created_at: -1 } },
      { $skip: pageSize * (pageIndex - 1) },
      { $limit: pageSize },
      this.productProject(),
    ];

    const [items, total] = await Promise.all([
      this.productModel.aggregate(itemsPipeline),
      this.productModel.aggregate([...pipeline, { $count: 'total' }]),
    ]);

    return {
      page_index: pageIndex,
      page_size: pageSize,
      items,
      total: total.length ? total[0].total : 0,
    };
  }

  async searchProducts(query: any) {
    const result = await this.getProducts({ ...query, text: query.q || query.text, page_size: query.page_size || 20 });
    return {
      results: result.items.map((item) => ({
        id: item.id,
        sku: item.sku,
        name: item.name,
        current_price: item.current_price,
        unit: item.unit,
        status: item.status,
        image_url: item.image_url,
        category: item.category,
      })),
      total: result.total,
    };
  }

  async getProductDetail(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const items = await this.productModel.aggregate([
      { $match: { _id: new Types.ObjectId(id) } },
      ...this.productLookups(),
      this.productProject(),
    ] as any[]);

    if (!items.length) {
      return null;
    }

    const [priceHistory, images] = await Promise.all([
      this.getPriceHistory(id, { page_size: 10 }),
      this.getProductImages(id),
    ]);

    return {
      ...items[0],
      price_history: priceHistory.items,
      images,
    };
  }

  async createProduct(body: any, req: IRequest) {
    const requiredError = this.validateProductRequiredFields(body);
    if (requiredError) {
      return { status: 400, data: {}, message: requiredError };
    }

    if (!Types.ObjectId.isValid(body.category_id)) {
      return { status: 400, data: {}, message: 'Nhóm hàng không hợp lệ' };
    }

    const category = await this.categoryModel.findById(body.category_id);
    if (!category) {
      return { status: 400, data: {}, message: 'Nhóm hàng không tồn tại' };
    }

    if (body.sku) {
      const duplicateSku = await this.productModel.findOne({ sku: body.sku });
      if (duplicateSku) {
        return { status: 400, data: {}, message: 'SKU đã tồn tại' };
      }
    }

    const warnings = await this.getSimilarProductWarnings(body.name);
    const now = Date.now();
    const product = await this.productModel.create({
      sku: body.sku || '',
      name: body.name,
      image: body.image || '',
      images: body.images || [],
      aliases: body.aliases || [],
      category_id: body.category_id,
      size: body.size || '',
      net: body.net || '',
      unit: body.unit || 'kg',
      box_weight: body.box_weight || '',
      origin: body.origin || '',
      description_internal: body.description_internal || '',
      sales_note: body.sales_note || '',
      current_price: Number(body.price || body.current_price || 0),
      status: body.status || ENUM_STATUS.ACTIVE,
      created_at: now,
      updated_at: now,
      created_by: req.userId || null,
      updated_by: req.userId || null,
    });

    await this.writeAudit(req, 'product.created', 'product', product._id.toString(), {}, product.toObject(), body.reason || '');

    if (product.current_price > 0) {
      await this.writePriceHistory(req, product._id, null, null, 0, product.current_price, body.reason || 'Tạo sản phẩm mới');
    }

    return {
      status: 200,
      data: {
        product,
        warnings,
      },
      message: 'Thành công',
    };
  }

  async updateProduct(id: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Sản phẩm không hợp lệ' };
    }

    const product = await this.productModel.findById(id);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    if (body.sku && req.actorType === 'AI' && !req.scopes?.includes('product:sku:update')) {
      return { status: 400, data: {}, message: 'AI chưa có quyền sửa SKU' };
    }

    if (body.sku && body.sku !== product.sku) {
      const duplicateSku = await this.productModel.findOne({ sku: body.sku, _id: { $ne: product._id } });
      if (duplicateSku) {
        return { status: 400, data: {}, message: 'SKU đã tồn tại' };
      }
    }

    const oldData = product.toObject();
    const fields = [
      'sku',
      'name',
      'image',
      'images',
      'aliases',
      'category_id',
      'size',
      'net',
      'unit',
      'box_weight',
      'origin',
      'description_internal',
      'sales_note',
    ];
    const update: any = {};
    fields.forEach((field) => {
      if (body[field] !== undefined) {
        update[field] = body[field];
      }
    });
    update.updated_at = Date.now();
    update.updated_by = req.userId || null;

    const newProduct = await this.productModel.findByIdAndUpdate(id, update, { new: true });
    await this.writeAudit(req, 'product.updated', 'product', id, oldData, newProduct.toObject(), body.reason || '');

    return { status: 200, data: newProduct, message: 'Thành công' };
  }

  async updateProductStatus(id: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Sản phẩm không hợp lệ' };
    }

    const allowedStatuses = [
      ENUM_STATUS.ACTIVE,
      ENUM_STATUS.INACTIVE,
      ENUM_STATUS.DISCONTINUED,
      ENUM_STATUS.DRAFT,
    ];
    if (!allowedStatuses.includes(body.status)) {
      return { status: 400, data: {}, message: 'Trạng thái không hợp lệ' };
    }

    const product = await this.productModel.findById(id);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    const oldData = product.toObject();
    const newProduct = await this.productModel.findByIdAndUpdate(id, {
      status: body.status,
      updated_at: Date.now(),
      updated_by: req.userId || null,
    }, { new: true });

    await this.writeAudit(req, 'product.status_updated', 'product', id, oldData, newProduct.toObject(), body.reason || '');

    return { status: 200, data: newProduct, message: 'Thành công' };
  }

  async getPrices(query: any) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 100);
    const match: any = {};

    if (query.product_id) {
      if (!Types.ObjectId.isValid(query.product_id)) {
        return { page_index: pageIndex, page_size: pageSize, items: [], total: 0 };
      }
      match.product_id = new Types.ObjectId(query.product_id);
    }

    if (query.price_id && Types.ObjectId.isValid(query.price_id)) {
      match._id = new Types.ObjectId(query.price_id);
    }

    const pipeline: any[] = [
      { $match: match },
      ...this.priceLookups(),
    ];

    const text = query.text || query.q;
    if (text) {
      const regex = this.escapeRegex(text.toString());
      pipeline.push({
        $match: {
          $or: [
            { 'product.name': { $regex: regex, $options: 'i' } },
            { 'product.sku': { $regex: regex, $options: 'i' } },
            { 'category.name': { $regex: regex, $options: 'i' } },
            { 'classify.name': { $regex: regex, $options: 'i' } },
          ],
        },
      });
    }

    const [items, total] = await Promise.all([
      this.priceListDetailModel.aggregate([
        ...pipeline,
        { $sort: { 'product.name': 1, price: -1 } },
        { $skip: pageSize * (pageIndex - 1) },
        { $limit: pageSize },
        this.priceProject(),
      ]),
      this.priceListDetailModel.aggregate([...pipeline, { $count: 'total' }]),
    ]);

    return {
      page_index: pageIndex,
      page_size: pageSize,
      items,
      total: total.length ? total[0].total : 0,
    };
  }

  async updateProductPrice(productId: string, body: any, req: IRequest, changeRequestId: any = null) {
    if (!Types.ObjectId.isValid(productId)) {
      return { status: 400, data: {}, message: 'Sản phẩm không hợp lệ' };
    }

    const product = await this.productModel.findById(productId);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    const newPrice = Number(body.new_price ?? body.price);
    if (!newPrice || newPrice < 0) {
      return { status: 400, data: {}, message: 'Giá mới không hợp lệ' };
    }

    const target = await this.resolvePriceTarget(productId, body);
    if (target.error) {
      return { status: 400, data: target, message: target.error };
    }

    const oldPrice = Number(target.price_detail?.price ?? product.current_price ?? 0);
    const warning = this.getPriceWarning(oldPrice, newPrice);

    if (warning && !body.confirm_large_change) {
      return { status: 400, data: { warning }, message: warning.message };
    }

    if (target.price_detail) {
      await this.priceListDetailModel.findByIdAndUpdate(target.price_detail._id, { price: newPrice });
    }

    const oldProduct = product.toObject();
    const newProduct = await this.productModel.findByIdAndUpdate(productId, {
      current_price: newPrice,
      updated_at: Date.now(),
      updated_by: req.userId || null,
    }, { new: true });

    const history = await this.writePriceHistory(
      req,
      product._id,
      target.price_detail?._id || null,
      changeRequestId,
      oldPrice,
      newPrice,
      body.reason || '',
      body.price_type || (target as any).price_type || '',
      body.unit || product.unit || 'kg',
    );

    await this.writeAudit(req, 'price.updated', 'product', productId, oldProduct, {
      ...newProduct.toObject(),
      price_detail_id: target.price_detail?._id,
      old_price: oldPrice,
      new_price: newPrice,
    }, body.reason || '');

    return {
      status: 200,
      data: {
        product_id: productId,
        price_detail_id: target.price_detail?._id || null,
        old_price: oldPrice,
        new_price: newPrice,
        warning,
        history_id: history._id,
      },
      message: 'Thành công',
    };
  }

  async getPriceHistory(productId: string, query: any = {}) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 50);

    if (!Types.ObjectId.isValid(productId)) {
      return { page_index: pageIndex, page_size: pageSize, items: [], total: 0 };
    }

    const match = { product_id: new Types.ObjectId(productId) };
    const [items, total] = await Promise.all([
      this.priceHistoryModel.aggregate([
        { $match: match },
        { $sort: { changed_at: -1 } },
        { $skip: pageSize * (pageIndex - 1) },
        { $limit: pageSize },
        {
          $project: {
            _id: 1,
            product_id: 1,
            price_detail_id: 1,
            old_price: 1,
            new_price: 1,
            price_type: 1,
            unit: 1,
            reason: 1,
            changed_by: 1,
            changed_by_type: 1,
            changed_at: 1,
            rolled_back: 1,
          },
        },
      ] as any[]),
      this.priceHistoryModel.countDocuments(match),
    ]);

    return {
      page_index: pageIndex,
      page_size: pageSize,
      items,
      total,
    };
  }

  async rollbackProductPrice(productId: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(productId) || !Types.ObjectId.isValid(body.history_id)) {
      return { status: 400, data: {}, message: 'Dữ liệu rollback không hợp lệ' };
    }

    const history = await this.priceHistoryModel.findOne({
      _id: body.history_id,
      product_id: productId,
      rolled_back: { $ne: true },
    });

    if (!history) {
      return { status: 400, data: {}, message: 'Lịch sử giá không tồn tại hoặc đã rollback' };
    }

    const product = await this.productModel.findById(productId);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    if (history.price_detail_id) {
      await this.priceListDetailModel.findByIdAndUpdate(history.price_detail_id, { price: history.old_price });
    }

    const oldData = product.toObject();
    const newProduct = await this.productModel.findByIdAndUpdate(productId, {
      current_price: history.old_price,
      updated_at: Date.now(),
      updated_by: req.userId || null,
    }, { new: true });
    await this.priceHistoryModel.findByIdAndUpdate(history._id, { rolled_back: true });

    await this.writeAudit(req, 'price.rollback', 'product', productId, oldData, {
      ...newProduct.toObject(),
      rolled_back_history_id: history._id,
      restored_price: history.old_price,
    }, body.reason || '');

    return { status: 200, data: { product_id: productId, restored_price: history.old_price }, message: 'Thành công' };
  }

  async getMedia(query: any) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 50);
    const productId = query.product_id?.toString();

    const rows: any[] = [];

    if (!productId || Types.ObjectId.isValid(productId)) {
      const mediaMatch: any = { status: { $ne: ENUM_STATUS.INACTIVE } };
      if (productId) {
        mediaMatch.product_id = new Types.ObjectId(productId);
      }
      const mediaRows = await this.mediaModel.aggregate([
        { $match: mediaMatch },
        {
          $lookup: {
            from: DATABASE_NAME.PRODUCT,
            localField: 'product_id',
            foreignField: '_id',
            as: 'product',
          },
        },
        { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            id: { $toString: '$_id' },
            _id: 1,
            url: 1,
            file_name: 1,
            alt: '$alt_text',
            product_id: { $toString: '$product_id' },
            product_name: '$product.name',
            is_primary: 1,
            sort_order: 1,
            status: 1,
            created_at: 1,
            source: { $literal: 'media' },
          },
        },
      ] as any[]);
      rows.push(...mediaRows);
    }

    const productMatch: any = {
      image: { $nin: ['', null] },
      status: { $ne: ENUM_STATUS.INACTIVE },
    };
    if (productId && Types.ObjectId.isValid(productId)) {
      productMatch._id = new Types.ObjectId(productId);
    }

    const productRows = await this.productModel.aggregate([
      { $match: productMatch },
      {
        $project: {
          id: { $concat: ['product-', { $toString: '$_id' }] },
          url: '$image',
          file_name: '$image',
          alt: '$name',
          product_id: { $toString: '$_id' },
          product_name: '$name',
          is_primary: { $literal: true },
          sort_order: { $literal: 0 },
          status: 1,
          created_at: 1,
          source: { $literal: 'product' },
        },
      },
    ]);
    rows.push(...productRows);

    if (!productId) {
      const storageRows = await this.storageImageDetailModel.aggregate([
        {
          $lookup: {
            from: DATABASE_NAME.STORAGE_IMAGE,
            localField: 'storage_image_id',
            foreignField: '_id',
            as: 'storage_image',
          },
        },
        { $unwind: { path: '$storage_image', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            id: { $concat: ['storage-', { $toString: '$_id' }] },
            url: '$image',
            file_name: '$image',
            alt: '$storage_image.name',
            storage_image_id: { $toString: '$storage_image_id' },
            storage_image_name: '$storage_image.name',
            is_primary: { $literal: false },
            sort_order: { $literal: 0 },
            status: { $literal: ENUM_STATUS.ACTIVE },
            created_at: 1,
            source: { $literal: 'storage_image' },
          },
        },
      ]);
      rows.push(...storageRows);
    }

    const text = query.text || query.q;
    const filteredRows = text
      ? rows.filter((row) => JSON.stringify(row).toLowerCase().includes(text.toString().toLowerCase()))
      : rows;

    filteredRows.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    const start = pageSize * (pageIndex - 1);

    return {
      page_index: pageIndex,
      page_size: pageSize,
      items: filteredRows.slice(start, start + pageSize),
      total: filteredRows.length,
    };
  }

  async getProductImages(productId: string) {
    if (!Types.ObjectId.isValid(productId)) {
      return [];
    }

    const [product, mediaRows] = await Promise.all([
      this.productModel.findById(productId),
      this.mediaModel.find({ product_id: productId, status: { $ne: ENUM_STATUS.INACTIVE } }).sort({ is_primary: -1, sort_order: 1 }),
    ]);

    if (!product) {
      return [];
    }

    const images = mediaRows.map((item) => ({
      id: item._id.toString(),
      url: item.url,
      file_name: item.file_name,
      alt: item.alt_text,
      product_id: productId,
      is_primary: item.is_primary,
      sort_order: item.sort_order,
      source: 'media',
    }));

    if (product.image) {
      images.unshift({
        id: `product-${product._id}`,
        url: product.image,
        file_name: product.image,
        alt: product.name,
        product_id: productId,
        is_primary: true,
        sort_order: 0,
        source: 'product',
      });
    }

    for (const item of product.images || []) {
      if (item?.url) {
        images.push({
          id: item.id || item._id || item.url,
          url: item.url,
          file_name: item.file_name || item.url,
          alt: item.alt || item.alt_text || product.name,
          product_id: productId,
          is_primary: !!item.is_primary,
          sort_order: item.sort_order || 0,
          source: 'product_images',
        });
      }
    }

    return images;
  }

  async createUploadedMedia(file: any, body: any, req: IRequest) {
    const now = Date.now();
    const url = `/uploads/${file.filename}`;
    const media = await this.mediaModel.create({
      url,
      file_name: file.filename,
      alt_text: body.alt || body.alt_text || '',
      product_id: body.product_id && Types.ObjectId.isValid(body.product_id) ? body.product_id : null,
      is_primary: body.is_primary === true || body.is_primary === 'true',
      sort_order: Number(body.sort_order || 0),
      created_at: now,
      updated_at: now,
      created_by: req.userId || null,
    });

    if (media.product_id && media.is_primary) {
      await this.productModel.findByIdAndUpdate(media.product_id, { image: url, updated_at: now });
    }

    await this.writeAudit(req, 'media.uploaded', 'media', media._id.toString(), {}, media.toObject(), body.reason || '');

    return {
      id: media._id,
      image_id: media._id,
      url: media.url,
      file_name: media.file_name,
      alt: media.alt_text,
    };
  }

  async assignImageToProduct(productId: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(productId)) {
      return { status: 400, data: {}, message: 'Sản phẩm không hợp lệ' };
    }

    const product = await this.productModel.findById(productId);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    const image = await this.resolveImage(body.image_id, body.url);
    if (!image) {
      return { status: 400, data: {}, message: 'Ảnh không tồn tại' };
    }

    const oldData = product.toObject();
    const mediaPayload = {
      url: image.url,
      file_name: image.file_name || image.url,
      alt_text: body.alt || image.alt || product.name,
      product_id: product._id,
      is_primary: body.is_primary === true || body.is_primary === 'true',
      sort_order: Number(body.sort_order || 0),
      status: ENUM_STATUS.ACTIVE,
      created_at: Date.now(),
      updated_at: Date.now(),
      created_by: req.userId || null,
    };

    const media = image.source === 'media'
      ? await this.mediaModel.findByIdAndUpdate(image.id, mediaPayload, { new: true })
      : await this.mediaModel.create(mediaPayload);

    const update: any = { updated_at: Date.now(), updated_by: req.userId || null };
    if (media.is_primary) {
      update.image = media.url;
    }

    const newProduct = await this.productModel.findByIdAndUpdate(productId, update, { new: true });
    await this.writeAudit(req, 'media.assigned', 'product', productId, oldData, {
      product: newProduct.toObject(),
      media: media.toObject(),
    }, body.reason || '');

    return { status: 200, data: media, message: 'Thành công' };
  }

  async removeProductImage(productId: string, imageId: string, req: IRequest) {
    if (!Types.ObjectId.isValid(productId)) {
      return { status: 400, data: {}, message: 'Sản phẩm không hợp lệ' };
    }

    const product = await this.productModel.findById(productId);
    if (!product) {
      return { status: 400, data: {}, message: 'Sản phẩm không tồn tại' };
    }

    const oldData = product.toObject();
    if (Types.ObjectId.isValid(imageId)) {
      await this.mediaModel.findOneAndUpdate({ _id: imageId, product_id: productId }, {
        status: ENUM_STATUS.INACTIVE,
        updated_at: Date.now(),
      });
    }

    const images = (product.images || []).filter((image) => image.id !== imageId && image._id?.toString() !== imageId);
    const update: any = { images, updated_at: Date.now(), updated_by: req.userId || null };
    if (`product-${product._id}` === imageId) {
      update.image = '';
    }
    const newProduct = await this.productModel.findByIdAndUpdate(productId, update, { new: true });

    await this.writeAudit(req, 'media.detached', 'product', productId, oldData, newProduct.toObject(), '');

    return { status: 200, data: {}, message: 'Thành công' };
  }

  async getAiCatalog(query: any) {
    const result = await this.getProducts({
      ...query,
      page_index: query.page_index || 1,
      page_size: query.page_size || 5000,
      status: query.status || ENUM_STATUS.ACTIVE,
    });

    return {
      generated_at: new Date().toISOString(),
      total: result.total,
      items: result.items,
    };
  }

  async createPriceUpdatePreview(body: any, req: IRequest) {
    const updates = Array.isArray(body.updates) ? body.updates : [];
    if (!updates.length) {
      return { status: 400, data: {}, message: 'Danh sách cập nhật giá đang trống' };
    }

    const changes = [];
    const warnings = [];

    for (const update of updates) {
      const resolved = await this.resolveProductForUpdate(update);
      if (resolved.error) {
        changes.push({
          ...update,
          can_apply: false,
          error: resolved.error,
        });
        continue;
      }

      const target = await this.resolvePriceTarget(resolved.product._id.toString(), update);
      if (target.error) {
        changes.push({
          ...update,
          product_id: resolved.product._id,
          product_name: resolved.product.name,
          can_apply: false,
          error: target.error,
          matches: target.matches,
        });
        continue;
      }

      const oldPrice = Number(target.price_detail?.price ?? resolved.product.current_price ?? 0);
      const newPrice = Number(update.new_price ?? update.price);
      const warning = this.getPriceWarning(oldPrice, newPrice);
      if (warning) {
        warnings.push({
          product_id: resolved.product._id,
          product_name: resolved.product.name,
          ...warning,
        });
      }

      changes.push({
        product_id: resolved.product._id,
        product_name: resolved.product.name,
        sku: resolved.product.sku || '',
        price_detail_id: target.price_detail?._id || null,
        classify_id: target.price_detail?.classify_id || update.classify_id || null,
        field: 'price',
        old_value: oldPrice,
        new_value: newPrice,
        difference: newPrice - oldPrice,
        difference_percent: oldPrice > 0 ? Number((((newPrice - oldPrice) / oldPrice) * 100).toFixed(2)) : null,
        reason: update.reason || body.reason || '',
        can_apply: !!newPrice && newPrice >= 0 && !target.error,
        warning,
      });
    }

    const now = Date.now();
    const changeRequest = await this.changeRequestModel.create({
      type: 'price_update',
      status: ENUM_STATUS.DRAFT,
      changes,
      warnings,
      note: body.note || body.reason || 'AI tạo bản preview cập nhật giá',
      created_by: req.userId || null,
      created_by_type: req.actorType || 'AI',
      created_at: now,
      updated_at: now,
    });

    await this.writeAudit(req, 'change_request.created', 'change_request', changeRequest._id.toString(), {}, changeRequest.toObject(), body.reason || '');

    return {
      status: 200,
      data: {
        preview_id: changeRequest._id,
        change_request_id: changeRequest._id,
        status: changeRequest.status,
        changes,
        warnings,
      },
      message: 'Thành công',
    };
  }

  async applyPriceUpdatePreview(body: any, req: IRequest) {
    const changeRequestId = body.preview_id || body.change_request_id;
    return this.applyChangeRequest(changeRequestId, req, true);
  }

  async createChangeRequest(body: any, req: IRequest) {
    const now = Date.now();
    const changeRequest = await this.changeRequestModel.create({
      type: body.type || 'general',
      status: ENUM_STATUS.DRAFT,
      changes: Array.isArray(body.changes) ? body.changes : [],
      warnings: Array.isArray(body.warnings) ? body.warnings : [],
      note: body.note || '',
      created_by: req.userId || null,
      created_by_type: req.actorType || 'AI',
      created_at: now,
      updated_at: now,
    });

    await this.writeAudit(req, 'change_request.created', 'change_request', changeRequest._id.toString(), {}, changeRequest.toObject(), body.reason || '');
    return { status: 200, data: changeRequest, message: 'Thành công' };
  }

  async getChangeRequests(query: any) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 50);
    const match: any = {};
    if (query.status) {
      match.status = query.status;
    }
    if (query.type) {
      match.type = query.type;
    }

    const [items, total] = await Promise.all([
      this.changeRequestModel.find(match).sort({ created_at: -1 }).skip(pageSize * (pageIndex - 1)).limit(pageSize),
      this.changeRequestModel.countDocuments(match),
    ]);

    return { page_index: pageIndex, page_size: pageSize, items, total };
  }

  async approveChangeRequest(id: string, req: IRequest) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Bản nháp không hợp lệ' };
    }

    const oldData = await this.changeRequestModel.findById(id);
    if (!oldData) {
      return { status: 400, data: {}, message: 'Bản nháp không tồn tại' };
    }

    const changeRequest = await this.changeRequestModel.findByIdAndUpdate(id, {
      status: ENUM_STATUS.APPROVED,
      approved_by: req.userId || null,
      approved_at: Date.now(),
      updated_at: Date.now(),
    }, { new: true });

    await this.writeAudit(req, 'change_request.approved', 'change_request', id, oldData.toObject(), changeRequest.toObject(), '');
    return { status: 200, data: changeRequest, message: 'Thành công' };
  }

  async rejectChangeRequest(id: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Bản nháp không hợp lệ' };
    }

    const oldData = await this.changeRequestModel.findById(id);
    if (!oldData) {
      return { status: 400, data: {}, message: 'Bản nháp không tồn tại' };
    }

    const changeRequest = await this.changeRequestModel.findByIdAndUpdate(id, {
      status: ENUM_STATUS.REJECTED,
      note: body.reason || oldData.note || '',
      updated_at: Date.now(),
    }, { new: true });

    await this.writeAudit(req, 'change_request.rejected', 'change_request', id, oldData.toObject(), changeRequest.toObject(), body.reason || '');
    return { status: 200, data: changeRequest, message: 'Thành công' };
  }

  async applyChangeRequest(id: string, req: IRequest, allowDraft = false) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Bản nháp không hợp lệ' };
    }

    const changeRequest = await this.changeRequestModel.findById(id);
    if (!changeRequest) {
      return { status: 400, data: {}, message: 'Bản nháp không tồn tại' };
    }
    if (changeRequest.status === ENUM_STATUS.APPLIED) {
      return { status: 400, data: {}, message: 'Bản nháp đã được áp dụng' };
    }
    if (!allowDraft && changeRequest.status !== ENUM_STATUS.APPROVED) {
      return { status: 400, data: {}, message: 'Bản nháp chưa được duyệt' };
    }

    const results = [];
    for (const change of changeRequest.changes || []) {
      if (change.can_apply === false) {
        results.push({ ...change, applied: false, error: change.error || 'Dòng này không đủ điều kiện áp dụng' });
        continue;
      }

      if (change.field === 'price' || change.type === 'price_update') {
        const result = await this.applyPriceChange(change, req, changeRequest._id);
        results.push(result);
      } else if (change.entity_type === 'product' && change.product_id && change.field) {
        const result = await this.applyProductFieldChange(change, req);
        results.push(result);
      } else {
        results.push({ ...change, applied: false, error: 'Loại thay đổi chưa được hỗ trợ' });
      }
    }

    const hasError = results.some((item) => item.applied === false);
    const newChangeRequest = await this.changeRequestModel.findByIdAndUpdate(changeRequest._id, {
      status: hasError ? ENUM_STATUS.PENDING : ENUM_STATUS.APPLIED,
      changes: results,
      applied_at: hasError ? 0 : Date.now(),
      updated_at: Date.now(),
    }, { new: true });

    await this.writeAudit(req, 'change_request.applied', 'change_request', changeRequest._id.toString(), changeRequest.toObject(), newChangeRequest.toObject(), changeRequest.note || '');

    return {
      status: hasError ? 400 : 200,
      data: newChangeRequest,
      message: hasError ? 'Có dòng chưa áp dụng được' : 'Thành công',
    };
  }

  async rollbackChangeRequest(id: string, body: any, req: IRequest) {
    if (!Types.ObjectId.isValid(id)) {
      return { status: 400, data: {}, message: 'Bản cập nhật không hợp lệ' };
    }

    const changeRequest = await this.changeRequestModel.findById(id);
    if (!changeRequest) {
      return { status: 400, data: {}, message: 'Bản cập nhật không tồn tại' };
    }
    if (changeRequest.status !== ENUM_STATUS.APPLIED) {
      return { status: 400, data: {}, message: 'Chỉ rollback được bản đã áp dụng' };
    }

    const results = [];
    for (const change of changeRequest.changes || []) {
      if (change.field === 'price' && change.applied !== false) {
        if (change.price_detail_id && Types.ObjectId.isValid(change.price_detail_id)) {
          await this.priceListDetailModel.findByIdAndUpdate(change.price_detail_id, { price: change.old_value });
        }
        if (change.product_id && Types.ObjectId.isValid(change.product_id)) {
          await this.productModel.findByIdAndUpdate(change.product_id, {
            current_price: change.old_value,
            updated_at: Date.now(),
            updated_by: req.userId || null,
          });
        }
        results.push({ ...change, rolled_back: true });
      } else if (change.entity_type === 'product' && change.product_id && change.field) {
        await this.productModel.findByIdAndUpdate(change.product_id, {
          [change.field]: change.old_value,
          updated_at: Date.now(),
          updated_by: req.userId || null,
        });
        results.push({ ...change, rolled_back: true });
      } else {
        results.push({ ...change, rolled_back: false });
      }
    }

    const newChangeRequest = await this.changeRequestModel.findByIdAndUpdate(id, {
      status: ENUM_STATUS.ROLLED_BACK,
      changes: results,
      rolled_back_at: Date.now(),
      updated_at: Date.now(),
    }, { new: true });

    await this.writeAudit(req, 'change_request.rollback', 'change_request', id, changeRequest.toObject(), newChangeRequest.toObject(), body.reason || '');
    return { status: 200, data: newChangeRequest, message: 'Thành công' };
  }

  async getAuditLogs(query: any) {
    const pageIndex = this.getPageIndex(query);
    const pageSize = this.getPageSize(query, 50);
    const match: any = {};
    if (query.entity_type) {
      match.entity_type = query.entity_type;
    }
    if (query.entity_id) {
      match.entity_id = query.entity_id;
    }
    if (query.action) {
      match.action = query.action;
    }

    const [items, total] = await Promise.all([
      this.auditLogModel.find(match).sort({ created_at: -1 }).skip(pageSize * (pageIndex - 1)).limit(pageSize),
      this.auditLogModel.countDocuments(match),
    ]);

    return { page_index: pageIndex, page_size: pageSize, items, total };
  }

  private async applyPriceChange(change: any, req: IRequest, changeRequestId: any) {
    if (!change.product_id || !Types.ObjectId.isValid(change.product_id)) {
      return { ...change, applied: false, error: 'Thiếu product_id' };
    }

    const result: any = await this.updateProductPrice(change.product_id.toString(), {
      price_id: change.price_detail_id,
      new_price: change.new_value,
      reason: change.reason,
      confirm_large_change: true,
    }, req, changeRequestId);

    return {
      ...change,
      applied: result.status === 200,
      error: result.status === 200 ? null : result.message,
      history_id: result.data?.history_id || null,
    };
  }

  private async applyProductFieldChange(change: any, req: IRequest) {
    if (!Types.ObjectId.isValid(change.product_id)) {
      return { ...change, applied: false, error: 'Sản phẩm không hợp lệ' };
    }

    const product = await this.productModel.findById(change.product_id);
    if (!product) {
      return { ...change, applied: false, error: 'Sản phẩm không tồn tại' };
    }

    const oldData = product.toObject();
    const newProduct = await this.productModel.findByIdAndUpdate(change.product_id, {
      [change.field]: change.new_value,
      updated_at: Date.now(),
      updated_by: req.userId || null,
    }, { new: true });

    await this.writeAudit(req, 'product.updated', 'product', change.product_id, oldData, newProduct.toObject(), change.reason || '');

    return { ...change, applied: true };
  }

  private async resolveProductForUpdate(update: any) {
    if (update.product_id && Types.ObjectId.isValid(update.product_id)) {
      const product = await this.productModel.findById(update.product_id);
      return product ? { product } : { error: 'Không tìm thấy sản phẩm theo product_id' };
    }

    if (update.sku) {
      const product = await this.productModel.findOne({ sku: update.sku });
      return product ? { product } : { error: 'Không tìm thấy sản phẩm theo SKU' };
    }

    if (update.name) {
      const products = await this.productModel.find({
        name: { $regex: `^${this.escapeRegex(update.name)}$`, $options: 'i' },
      }).limit(2);
      if (products.length === 1) {
        return { product: products[0] };
      }
      if (products.length > 1) {
        return { error: 'Tên sản phẩm bị trùng, cần product_id hoặc sku rõ ràng' };
      }
    }

    return { error: 'Không xác định được sản phẩm' };
  }

  private async resolvePriceTarget(productId: string, body: any) {
    const match: any = { product_id: new Types.ObjectId(productId) };

    if (body.price_id) {
      if (!Types.ObjectId.isValid(body.price_id)) {
        return { error: 'Dòng giá không hợp lệ' };
      }
      const priceDetail = await this.priceListDetailModel.findOne({
        _id: body.price_id,
        product_id: productId,
      });
      return priceDetail ? { price_detail: priceDetail } : { error: 'Dòng giá không tồn tại' };
    }

    if (body.classify_id) {
      if (!Types.ObjectId.isValid(body.classify_id)) {
        return { error: 'Phân loại giá không hợp lệ' };
      }
      match.classify_id = new Types.ObjectId(body.classify_id);
    }

    const rows = await this.priceListDetailModel.find(match).limit(20);
    if (rows.length === 0) {
      return { price_detail: null };
    }
    if (rows.length === 1) {
      return { price_detail: rows[0] };
    }

    const matches = rows.map((row) => ({
      price_id: row._id,
      classify_id: row.classify_id,
      price_list_id: row.price_list_id,
      price: row.price,
    }));

    return {
      error: 'Sản phẩm có nhiều dòng giá, cần truyền price_id hoặc classify_id để tránh cập nhật nhầm',
      matches,
    };
  }

  private async resolveImage(imageId: string, url: string) {
    if (url) {
      return { id: url, url, file_name: url, alt: '', source: 'url' };
    }

    if (!imageId) {
      return null;
    }

    if (imageId.startsWith('product-')) {
      const productId = imageId.replace('product-', '');
      if (!Types.ObjectId.isValid(productId)) {
        return null;
      }
      const product = await this.productModel.findById(productId);
      return product?.image ? {
        id: imageId,
        url: product.image,
        file_name: product.image,
        alt: product.name,
        source: 'product',
      } : null;
    }

    if (imageId.startsWith('storage-')) {
      const storageId = imageId.replace('storage-', '');
      if (!Types.ObjectId.isValid(storageId)) {
        return null;
      }
      const image = await this.storageImageDetailModel.findById(storageId);
      return image?.image ? {
        id: imageId,
        url: image.image,
        file_name: image.image,
        alt: '',
        source: 'storage_image',
      } : null;
    }

    if (Types.ObjectId.isValid(imageId)) {
      const media = await this.mediaModel.findById(imageId);
      return media ? {
        id: media._id,
        url: media.url,
        file_name: media.file_name,
        alt: media.alt_text,
        source: 'media',
      } : null;
    }

    return null;
  }

  private async writeAudit(req: IRequest, action: string, entityType: string, entityId: string, oldData: any, newData: any, reason: string) {
    return this.auditLogModel.create({
      actor_type: req.actorType || 'user',
      actor_id: req.userId && Types.ObjectId.isValid(req.userId) ? req.userId : null,
      actor_name: req.actorName || '',
      action,
      entity_type: entityType,
      entity_id: entityId,
      old_data: oldData || {},
      new_data: newData || {},
      reason: reason || '',
      ip_address: this.getIp(req),
      user_agent: req.headers?.['user-agent']?.toString() || '',
      created_at: Date.now(),
    });
  }

  private async writePriceHistory(
    req: IRequest,
    productId: any,
    priceDetailId: any,
    changeRequestId: any,
    oldPrice: number,
    newPrice: number,
    reason: string,
    priceType = '',
    unit = 'kg',
  ) {
    return this.priceHistoryModel.create({
      product_id: productId,
      price_detail_id: priceDetailId,
      change_request_id: changeRequestId,
      old_price: oldPrice,
      new_price: newPrice,
      price_type: priceType,
      unit,
      changed_by: req.userId && Types.ObjectId.isValid(req.userId) ? req.userId : null,
      changed_by_type: req.actorType || 'user',
      reason: reason || '',
      changed_at: Date.now(),
    });
  }

  private productLookups() {
    return [
      {
        $lookup: {
          from: DATABASE_NAME.CATEGORY,
          localField: 'category_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: DATABASE_NAME.PRICE_LIST_DETAIL,
          localField: '_id',
          foreignField: 'product_id',
          as: 'price_rows',
        },
      },
      {
        $lookup: {
          from: DATABASE_NAME.MEDIA,
          localField: '_id',
          foreignField: 'product_id',
          as: 'media_rows',
          pipeline: [
            { $match: { status: { $ne: ENUM_STATUS.INACTIVE } } },
            { $sort: { is_primary: -1, sort_order: 1, created_at: -1 } },
          ],
        },
      },
    ];
  }

  private productProject() {
    return {
      $project: {
        _id: 1,
        id: { $toString: '$_id' },
        sku: { $ifNull: ['$sku', ''] },
        name: 1,
        category_id: { $toString: '$category_id' },
        category_name: '$category.name',
        category: {
          id: { $toString: '$category._id' },
          name: '$category.name',
        },
        aliases: { $ifNull: ['$aliases', []] },
        size: { $ifNull: ['$size', ''] },
        net: { $ifNull: ['$net', ''] },
        unit: { $ifNull: ['$unit', 'kg'] },
        box_weight: { $ifNull: ['$box_weight', ''] },
        origin: { $ifNull: ['$origin', ''] },
        description_internal: { $ifNull: ['$description_internal', ''] },
        sales_note: { $ifNull: ['$sales_note', ''] },
        current_price: {
          $cond: [
            { $gt: ['$current_price', 0] },
            '$current_price',
            { $ifNull: [{ $arrayElemAt: ['$price_rows.price', 0] }, 0] },
          ],
        },
        price_tiers: '$price_rows',
        image_url: '$image',
        images: {
          $concatArrays: [
            {
              $cond: [
                { $ne: ['$image', ''] },
                [{ id: { $concat: ['product-', { $toString: '$_id' }] }, url: '$image', alt: '$name', is_primary: true }],
                [],
              ],
            },
            {
              $map: {
                input: '$media_rows',
                as: 'media',
                in: {
                  id: { $toString: '$$media._id' },
                  url: '$$media.url',
                  alt: '$$media.alt_text',
                  is_primary: '$$media.is_primary',
                },
              },
            },
          ],
        },
        status: 1,
        created_at: 1,
        updated_at: 1,
        created_by: 1,
        updated_by: 1,
      },
    };
  }

  private priceLookups() {
    return [
      {
        $lookup: {
          from: DATABASE_NAME.PRODUCT,
          localField: 'product_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: DATABASE_NAME.CATEGORY,
          localField: 'category_id',
          foreignField: '_id',
          as: 'category',
        },
      },
      { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: DATABASE_NAME.CLASSIFY,
          localField: 'classify_id',
          foreignField: '_id',
          as: 'classify',
        },
      },
      { $unwind: { path: '$classify', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: DATABASE_NAME.PRICE_LIST,
          localField: 'price_list_id',
          foreignField: '_id',
          as: 'price_list',
        },
      },
      { $unwind: { path: '$price_list', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: DATABASE_NAME.PARTNER,
          localField: 'price_list.partner_id',
          foreignField: '_id',
          as: 'partner',
        },
      },
      { $unwind: { path: '$partner', preserveNullAndEmptyArrays: true } },
    ];
  }

  private priceProject() {
    return {
      $project: {
        _id: 1,
        id: { $toString: '$_id' },
        product_id: { $toString: '$product._id' },
        sku: '$product.sku',
        name: '$product.name',
        category_id: { $toString: '$category._id' },
        category_name: '$category.name',
        classify_id: { $toString: '$classify._id' },
        classify_name: '$classify.name',
        price: 1,
        unit: { $ifNull: ['$product.unit', 'kg'] },
        min_quantity: { $literal: 0 },
        price_type: '$classify.name',
        price_list_id: { $toString: '$price_list._id' },
        partner_id: { $toString: '$partner._id' },
        partner_name: '$partner.name',
        effective_from: '$price_list.created_at',
        updated_at: '$price_list.last_updated_at',
      },
    };
  }

  private buildProductMatch(query: any) {
    const match: any = {
      status: query.status ? query.status : { $ne: ENUM_STATUS.INACTIVE },
    };

    if (query.category_id && Types.ObjectId.isValid(query.category_id)) {
      match.category_id = new Types.ObjectId(query.category_id);
    }
    if (query.sku) {
      match.sku = query.sku;
    }

    return match;
  }

  private validateProductRequiredFields(body: any) {
    if (!body.name) {
      return 'Thiếu tên sản phẩm';
    }
    if (!body.category_id) {
      return 'Thiếu nhóm hàng';
    }
    if (!body.unit) {
      return 'Thiếu đơn vị tính';
    }
    if (!body.price && !body.current_price && body.status !== ENUM_STATUS.DRAFT) {
      return 'Thiếu giá sản phẩm';
    }
    return null;
  }

  private async getSimilarProductWarnings(name: string) {
    if (!name) {
      return [];
    }
    const words = name.split(/\s+/).filter(Boolean).slice(0, 3);
    if (!words.length) {
      return [];
    }
    const regex = words.map((word) => this.escapeRegex(word)).join('|');
    const similar = await this.productModel.find({
      name: { $regex: regex, $options: 'i' },
      status: { $ne: ENUM_STATUS.INACTIVE },
    }).limit(5);

    return similar.map((product) => ({
      type: 'similar_name',
      product_id: product._id,
      name: product.name,
      sku: product.sku,
    }));
  }

  private getPriceWarning(oldPrice: number, newPrice: number) {
    if (!oldPrice || oldPrice <= 0) {
      return null;
    }

    const differencePercent = Number((((newPrice - oldPrice) / oldPrice) * 100).toFixed(2));
    if (Math.abs(differencePercent) < PRICE_CHANGE_WARNING_PERCENT) {
      return null;
    }

    return {
      type: 'large_price_change',
      old_price: oldPrice,
      new_price: newPrice,
      difference_percent: differencePercent,
      message: `Giá thay đổi ${differencePercent}% so với giá cũ, cần xác nhận trước khi áp dụng`,
    };
  }

  private getPageIndex(query: any) {
    return Number(query.page_index) > 0 ? Number(query.page_index) : 1;
  }

  private getPageSize(query: any, defaultSize: number) {
    const pageSize = Number(query.page_size) > 0 ? Number(query.page_size) : defaultSize;
    return Math.min(pageSize, 5000);
  }

  private escapeRegex(value: string) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private getIp(req: IRequest) {
    return req.headers?.['x-forwarded-for']?.toString().split(',')[0] || req.ip || '';
  }
}
