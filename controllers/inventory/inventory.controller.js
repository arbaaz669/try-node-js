// prisma client
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { DEFAULT_LIMIT } = require("../../config/pagination")

const Decimal = require('decimal.js');
exports.listInventory = async (req, res) => {
    try {
        const {
            code,
            name,
            item_type,
            supplier,
            created_at_from,
            created_at_to,
            updated_at_from,
            updated_at_to,
            page = 1,
            pageSize = DEFAULT_LIMIT
        } = req.query;

        const where = {
            ...(code && { code: { contains: code } }),
            ...(name && { name: { contains: name } }),
            ...(item_type && { item_type }),
            //   ...(supplier && { current_supplier_id: Number(supplier) }),
            ...(created_at_from && { created_at: { gte: new Date(created_at_from) } }),
            ...(created_at_to && { created_at: { lte: new Date(created_at_to) } }),
            ...(updated_at_from && { updated_at: { gte: new Date(updated_at_from) } }),
            ...(updated_at_to && { updated_at: { lte: new Date(updated_at_to) } }),
        };

        const items = await prisma.inventory.findMany({
            where,
            orderBy: { created_at: 'desc' },
            skip: (page - 1) * pageSize,
            take: Number(pageSize),
        });

        const total = items.count
        const totalPages = Math.ceil(total / Number(DEFAULT_LIMIT));
        return res.json({
            count: total,
            page_size: DEFAULT_LIMIT,
            current_page: Number(page),
            results: items,
            totalPages,
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


exports.listInventoryDropdown = async (req, res) => {
    const { search } = req.query;

    const items = await prisma.inventory.findMany({
        where: search
            ? { name: { contains: search } }
            : {},
        orderBy: { created_at: 'desc' }
    });

    res.json(items);
};


exports.getInventory = async (req, res) => {
    const id = Number(req.params.id);

    const item = await prisma.inventory.findUnique({
        where: { id: id },
        include: {
            supplierPricing: true,
        }
    });

    if (!item) {
        return res.status(404).json({ message: "Inventory not found" });
    }
    const resData = {
        ...item,
        "supplier_prices": item.supplierPricing.map(sp => ({
            supplier: sp.supplierId,
            purchase_price: sp.purchase_price
        }))
    }
    res.json(resData);
};



exports.createInventory = async (req, res) => {
    try {
        const data = req.body;

        const unitsPerPurchase = new Decimal(data.units_per_purchase || 1);

        const supplierPrices = data.supplier_prices;
        const currentSupplierId = data.current_supplier;

        if (!Array.isArray(supplierPrices)) {
            return res.status(400).json({ message: "supplier_prices must be list" });
        }

        let currentSupplierPrice = null;

        for (let sp of supplierPrices) {
            if (sp.supplier === currentSupplierId) {
                currentSupplierPrice = new Decimal(sp.purchase_price);
                break;
            }
        }

        const inventory = await prisma.inventory.create({
            data: {
                code: data.code,
                name: data.name,
                item_type: data.item_type,
                purchase_unit: data.purchase_unit,
                consumption_unit: data.consumption_unit,
                units_per_purchase: unitsPerPurchase,
            }
        });
        for (let sp of supplierPrices) {
            await prisma.supplierPricing.create({
                data: {
                    inventoryId: inventory.id,
                    supplierId: sp.supplier,
                    purchase_price: new Decimal(sp.purchase_price)
                }
            })
        }

        res.status(201).json({ message: "Inventory created" });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


exports.updateInventory = async (req, res) => {
    const id = Number(req.params.id);
    const data = req.body;
    const unitsPerPurchase = new Decimal(data.units_per_purchase || 1);
    const inventory = await prisma.inventory.findUnique({
        where: { id },
        // include: { supplier_pricing: true }
    });

    if (!inventory) {
        return res.status(404).json({ message: "Not found" });
    }

    await prisma.inventory.update({
        where: { id },
        data: {
            code: data.code,
            name: data.name,
            item_type: data.item_type,
            purchase_unit: data.purchase_unit,
            consumption_unit: data.consumption_unit,
            units_per_purchase: unitsPerPurchase,
            // cost_per_consumption_unit: costPerUnit,
            // current_supplier_id: currentSupplierId
        }
    });
    if (data.supplier_prices) {
        await prisma.supplierPricing.deleteMany({
            where: {
                inventoryId: id
            }
        });
        await prisma.$transaction(
            data.supplier_prices.map(sp =>

                prisma.supplierPricing.upsert({
                    where: {
                        inventoryId_supplierId: {
                            inventoryId: id,
                            supplierId: sp.supplier
                        }
                    },
                    update: {
                        purchase_price: sp.purchase_price,
                        supplierId: sp.supplier
                    },
                    create: {
                        inventoryId: id,
                        supplierId: sp.supplier,
                        purchase_price: sp.purchase_price
                    }
                })
            )
        )
    }


    res.json({ message: "Updated successfully" });
};


exports.deleteInventory = async (req, res) => {
    const id = Number(req.params.id);

    await prisma.inventory.delete({
        where: { id }
    });

    res.json({ message: "Deleted" });
};


exports.bulkDeleteInventory = async (req, res) => {
    const { ids } = req.body;

    if (!Array.isArray(ids)) {
        return res.status(400).json({ message: "Invalid ids" });
    }

    const result = await prisma.inventory.deleteMany({
        where: {
            id: { in: ids }
        }
    });

    res.json({
        message: `Deleted ${result.count} items`
    });
};