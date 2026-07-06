const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();


// CREATE
exports.createSupplier = async (req, res) => {
    try {
        const supplier = await prisma.supplier.create({
            data: req.body
        });

        res.status(201).json({
            message: "Supplier created",
            id: supplier.id
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


// GET ONE
exports.getSupplier = async (req, res) => {
    const id = Number(req.params.id);

    const supplier = await prisma.supplier.findUnique({
        where: { id }
    });

    if (!supplier) {
        return res.status(404).json({ message: "Supplier not found" });
    }

    res.json(supplier);
};


// LIST (with filters + pagination)
exports.listSuppliers = async (req, res) => {
    try {
        const {
            company_name,
            phone,
            email,
            created_at_from,
            created_at_to,
            page = 1,
            pageSize = 10
        } = req.query;

        const where = {
            ...(company_name && { company_name: { contains: company_name } }),
            ...(phone && { phone: { contains: phone } }),
            ...(email && { email: { contains: email } }),
            ...(created_at_from && {
                created_at: { gte: new Date(created_at_from) }
            }),
            ...(created_at_to && {
                created_at: { lte: new Date(created_at_to) }
            }),
        };

        const pageNum = Math.max(1, Number(page));
        const size = Math.max(1, Number(pageSize));

        const [data, total] = await Promise.all([
            prisma.supplier.findMany({
                where,
                orderBy: { created_at: 'desc' },
                skip: (pageNum - 1) * size,
                take: size,
            }),
            prisma.supplier.count({ where })
        ]);

        res.json({
            count: total,
            page: pageNum,
            pageSize: size,
            results: data
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};


// DROPDOWN
exports.dropdownSuppliers = async (req, res) => {
    const suppliers = await prisma.supplier.findMany({
        select: {
            id: true,
            company_name: true
        },
        orderBy: { created_at: 'desc' }
    });

    res.json(suppliers);
};


// UPDATE
exports.updateSupplier = async (req, res) => {
    const id = Number(req.params.id);

    try {
        await prisma.supplier.update({
            where: { id },
            data: req.body
        });

        res.json({ message: "Supplier updated successfully" });

    } catch (err) {
        res.status(404).json({ message: "Supplier not found" });
    }
};


// DELETE
exports.deleteSupplier = async (req, res) => {
    const id = Number(req.params.id);

    try {
        await prisma.supplier.delete({
            where: { id }
        });

        res.json({ message: "Supplier deleted successfully" });

    } catch (err) {
        res.status(404).json({ message: "Supplier not found" });
    }
};


// BULK DELETE
exports.bulkDeleteSupplier = async (req, res) => {
    const { ids } = req.body;

    if (!Array.isArray(ids)) {
        return res.status(400).json({ message: "Invalid ids" });
    }

    const result = await prisma.supplier.deleteMany({
        where: {
            id: { in: ids }
        }
    });

    res.json({
        message: `Deleted ${result.count} suppliers`
    });
};