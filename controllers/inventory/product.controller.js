const { PrismaClient } = require("@prisma/client");
const { DEFAULT_LIMIT } = require("../../config/pagination");
const prisma = new PrismaClient();
const { mapProductAttributes } = require("../../mappers/product.mapper")


const getProducts = async (req, res) => {
    const { name, code, status, sort, page = 1, } = req.query;
    const limit = DEFAULT_LIMIT
    const products = await prisma.product.findMany({
        where: {
            name: name ? { contains: name, mode: "insensitive" } : undefined,
            code: code ? { contains: code, mode: "insensitive" } : undefined,
            status: status || undefined,
        },
        orderBy: sort ? { [sort]: "asc" } : { created_at: "desc" },
        include: {
            images: true,
            variants: true,
        },
    });

    const total = await prisma.product.count({
        where: {
            name: name ? { contains: name, mode: "insensitive" } : undefined,
            code: code ? { contains: code, mode: "insensitive" } : undefined,
            status: status || undefined,
        },
    });
    const totalPages = Math.ceil(total / Number(limit));
    return res.json({
        count: total,
        page_size: limit,
        current_page: Number(page),
        results: products,
        totalPages,
    });
};



const getProductById = async (req, res) => {
    const { id } = req.params;

    try {
        const product = await prisma.product.findUnique({
            where: { id: Number(id) },
            include: {
                images: true,
                variants: true,
                categories: true,
                ProductFAQ: true,
                company: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                productAttributeValues: {
                    include: {
                        attribute: true   // ✅ ADD THIS
                    }
                },
            },
        });

        if (!product) {
            return res.status(404).json({ error: "Product not found" });
        }

        const response = {
            ...product,
            faqs: product.ProductFAQ,
            company_name: product?.company?.name || "No company",
            company_id: product?.company?.id || "No company",
            attribute_values: mapProductAttributes(product)
        };
        return res.json(response);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


const createProduct = async (req, res) => {
    try {
        const {
            name,
            code,
            description,
            regular_price,
            vat_percent,
            categories = [],
            images_upload = [],
            variants = [],
            faqs = [],
            attribute_values = [],
            company,
            sort_order,
            discount_type,
            discount_value,
        } = req.body;
        let number_sort_order = Number(sort_order)
        let number_discount_value = Number(discount_value)
        const product = await prisma.$transaction(async (tx) => {
            const newProduct = await tx.product.create({
                data: {
                    name,
                    code,
                    description,
                    regular_price,
                    vat_percent,
                    companyId: company,
                    sort_order: number_sort_order,
                    discount_value: number_discount_value,
                    discount_type,
                },
            });

            // categories
            if (categories.length) {
                await tx.productCategory.createMany({
                    data: categories.map((catId) => ({
                        productId: newProduct.id,
                        categoryId: catId,
                    })),
                });
            }
            if (attribute_values.length > 0) {
                for (const attribute_value of attribute_values) {
                    const attribute_id = Number(attribute_value.attribute)
                    if (!attribute_id) {
                        continue
                    }
                    const attibute = await tx.ProductAttribute.findUnique({
                        where: { id: attribute_id }
                    })
                    const data_type = attibute.data_type
                    const raw_value = attribute_value.value
                    if (!raw_value) {
                        return res.status(400).json({ detail: "Missing value for attribute" })
                    }
                    if (data_type == "number") {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: newProduct.id,
                                attributeId: attribute_id,
                                value_number: raw_value
                            }

                        })
                    } else if (data_type == "boolean") {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: newProduct.id,
                                attributeId: attribute_id,
                                value_boolean: raw_value
                            }

                        })
                    } else {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: newProduct.id,
                                attributeId: attribute_id,
                                value_string: raw_value
                            }

                        })
                    }

                }
            }
            // images
            if (images_upload.length) {
                await tx.productImage.createMany({
                    data: images_upload.map((img) => ({
                        image: img.image,
                        alt_text: img.alt_text ?? null,
                        sort_order: img.sort_order ?? 0,
                        productId: newProduct.id,
                    })),
                });
            }

            if (!variants.length) {
                await tx.productVariant.create({
                    data: {
                        name: newProduct.name,
                        sku: `${newProduct.id}-DEFAULT`,
                        default: true,
                        productId: newProduct.id,
                        regular_price: newProduct.total_price,
                    },
                });
            } else {
                for (const variant of variants) {
                    await tx.productVariant.create({
                        data: {
                            name: variant.name,
                            sku: variant.sku ?? null,
                            default: variant.default ?? false,
                            status: variant.status ?? "active",
                            regular_price: Number(variant.regular_price || 0),
                            productId: newProduct.id,
                        },
                    });
                }
                await tx.product.update({
                    where: { id: newProduct.id },
                    data: {
                        regular_price: 0.0,
                    },
                });
            }
            if (faqs.length > 0) {
                for (const faq of faqs) {
                    await tx.ProductFAQ.create({
                        data: {
                            productId: newProduct.id,
                            question: faq.question,
                            answer: faq.answer
                        }
                    })
                }
            }
            return newProduct;
        });

        res.status(201).json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};




const updateProduct = async (req, res) => {
    const { id } = req.params;

    try {
        const data = req.body;
        let variants = data.variants || []
        let attribute_values = data.attribute_values || []
        let faqs = data.faqs || []
        const product = await prisma.$transaction(async (tx) => {
            const updated = await tx.product.update({
                where: { id: Number(id) },
                data: {
                    name: data.name,
                    code: data.code,
                    description: data.description,
                    regular_price: data.regular_price,
                    promotional_price: data.promotional_price,
                    cost_price: data.cost_price,
                    discount_type: data.discount_type,
                    vat_percent: data.vat_percent,
                    status: data.status,
                    total_price: data.total_price,
                    discount_value: data.discount_value,
                    sort_order: Number(data.sort_order),
                },
            });
            if (attribute_values.length > 0) {
                await tx.productAttributeValue.deleteMany({
                    where: { productId: updated.id }
                })
                for (const attribute_value of attribute_values) {
                    const attribute_id = Number(attribute_value.attribute)
                    if (!attribute_id) {
                        continue
                    }
                    const attibute = await tx.ProductAttribute.findUnique({
                        where: { id: attribute_id }
                    })
                    const data_type = attibute.data_type
                    const raw_value = attribute_value.value
                    if (!raw_value) {
                        return res.status(400).json({ detail: "Missing value for attribute" })
                    }
                    if (data_type == "number") {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: updated.id,
                                attributeId: attribute_id,
                                value_number: raw_value
                            }

                        })
                    } else if (data_type == "boolean") {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: updated.id,
                                attributeId: attribute_id,
                                value_boolean: raw_value
                            }

                        })
                    } else {
                        await tx.productAttributeValue.create({
                            data: {
                                productId: updated.id,
                                attributeId: attribute_id,
                                value_string: raw_value
                            }

                        })
                    }

                }
            } else {
                await tx.productAttributeValue.deleteMany({
                    where: { productId: updated.id }
                })
            }
            // replace categories
            if (data.categories) {
                await tx.productCategory.deleteMany({
                    where: { productId: updated.id },
                });

                await tx.productCategory.createMany({
                    data: data.categories.map((c) => ({
                        productId: updated.id,
                        categoryId: c,
                    })),
                });
            }
            if (faqs.length > 0) {
                await tx.productFAQ.deleteMany({
                    where: { productId: updated.id }
                })
                for (const faq of faqs) {
                    await tx.ProductFAQ.create({
                        data: {
                            productId: updated.id,
                            question: faq.question,
                            answer: faq.answer
                        }
                    })
                }
            } else {
                await tx.productFAQ.deleteMany({
                    where: { productId: updated.id }
                })
            }
            // images
            if (data.images_upload.length > 0) {
                for (const img of data.images_upload) {
                    if (img.id) {
                        continue
                    } else {
                        await tx.productImage.create({
                            data: {
                                image: img.image,
                                alt_text: img.alt_text,
                                sort_order: img.sort_order,
                                productId: updated.id,
                            },
                        });
                    }
                }
            } else {
                await tx.productImage.deleteMany({
                    where: { productId: updated.id },
                });
            }

            if (data.deleted_images.length > 0) {
                for (const img of data.deleted_images) {
                    await tx.productImage.delete({
                        where: { id: img }
                    })
                }
            }
            if (!variants.length) {
                await tx.productVariant.deleteMany({
                    where: {
                        productId: updated.id
                    }
                })
                await tx.productVariant.create({
                    data: {
                        name: updated.name,
                        sku: `${updated.id}-DEFAULT`,
                        default: true,
                        productId: updated.id,
                        regular_price: updated.total_price,
                    },
                });
            } else {
                not_removed_variant = []
                for (const variant of variants) {
                    if (variant.id) {
                        await tx.productVariant.update({
                            where: { id: variant.id },
                            data: {
                                name: variant.name,
                                sku: variant.sku ?? null,
                                default: variant.default ?? false,
                                status: variant.status ?? "active",
                                regular_price: Number(variant.regular_price || 0),
                                productId: updated.id,
                            }
                        })
                        not_removed_variant.push(variant.id)
                    } else {
                        created_variant = await tx.productVariant.create({
                            data: {
                                name: variant.name,
                                sku: variant.sku ?? null,
                                default: variant.default ?? false,
                                status: variant.status ?? "active",
                                regular_price: Number(variant.regular_price || 0),
                                productId: updated.id,
                            },
                        });
                        not_removed_variant.push(created_variant.id)
                    }
                }
                await tx.productVariant.deleteMany({
                    where: {
                        productId: updated.id,
                        id: { notIn: not_removed_variant }
                    }
                })
                await tx.product.update({
                    where: { id: updated.id },
                    data: {
                        regular_price: 0.0,
                    },
                });
            }
            return updated;
        });

        res.json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};



const deleteProduct = async (req, res) => {
    const { id } = req.params;

    try {
        await prisma.product.delete({
            where: { id: Number(id) },
        });

        res.json({ message: "Product deleted successfully" });
    } catch (error) {
        res.status(404).json({ error: "Product not found" });
    }
};


const bulkDeleteProducts = async (req, res) => {
    try {
        const { ids } = req.body;

        // validation
        if (!Array.isArray(ids) || !ids.every((id) => typeof id === "number")) {
            return res.status(400).json({
                error: "Invalid 'ids'. Must be an array of numbers",
            });
        }

        const result = await prisma.product.deleteMany({
            where: {
                id: { in: ids },
            },
        });

        if (result.count === 0) {
            return res.status(404).json({
                error: "No matching products found",
            });
        }

        res.json({
            message: `Deleted ${result.count} products`,
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};



const searchProducts = async (req, res) => {
    const { search } = req.query;

    if (!search) return res.json([]);

    const products = await prisma.product.findMany({
        where: {
            name: {
                contains: search,
                mode: "insensitive",
            },
        },
        select: {
            id: true,
            name: true,
            code: true,
            total_price: true,
            promotional_price: true,
            vat_percent: true,
        },
    });

    res.json(products);
};


module.exports = {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
    getProductById,
    searchProducts,
};