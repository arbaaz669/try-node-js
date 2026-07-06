const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { DEFAULT_LIMIT } = require("../config/pagination")

exports.listCompanies = async (req, res) => {
    try {
        const { name, location, status, created_from, created_to, page = 1, limit = DEFAULT_LIMIT } = req.query;

        const where = {
            ...(name && { name: { contains: name, mode: 'insensitive' } }),
            ...(location && { location: { contains: location, mode: 'insensitive' } }),
            ...(status && { status }),
            ...(created_from && { created_at: { gte: new Date(created_from) } }),
            ...(created_to && {
                created_at: {
                    ...(created_from && { gte: new Date(created_from) }),
                    lte: new Date(created_to),
                },
            }),
        };

        const companies = await prisma.company.findMany({
            where,
            orderBy: { created_at: 'desc' },
            skip: (page - 1) * Number(limit),
            take: Number(limit),
        });

        const total = await prisma.company.count({ where });
        const totalPages = Math.ceil(total / Number(limit));

        return res.json({
            count: total,
            page_size: limit,
            current_page: Number(page),
            results: companies,
            totalPages,
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.listCompaniesDropdown = async (req, res) => {
    try {
        const companies = await prisma.company.findMany({
            where: { status: 'active' },
            select: {
                id: true,
                name: true,
                short_name: true,
                logo: true,
            },
        });

        res.json(companies);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getCompany = async (req, res) => {
    try {
        const id = Number(req.params.id);

        const company = await prisma.company.findUnique({
            where: { id },
        });

        if (!company) {
            return res.status(404).json({ detail: "Company not found" });
        }

        res.json(company);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createCompany = async (req, res) => {
    try {
        const company = await prisma.company.create({
            data: req.body,
        });

        res.status(201).json({
            detail: "Company created successfully",
            data: company,
        });

    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};



exports.updateCompany = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const data = { ...req.body };

        // Handle logo logic like Django
        if (typeof data.logo === 'string' && data.logo.startsWith('/v1/media/')) {
            delete data.logo;
        }

        const company = await prisma.company.update({
            where: { id },
            data,
        });

        res.json({
            detail: "Company updated successfully",
            data: company,
        });

    } catch (error) {
        res.status(400).json({ error: error.message });
    }
};


exports.deleteCompany = async (req, res) => {
    try {
        const id = Number(req.params.id);

        await prisma.company.delete({
            where: { id },
        });

        res.status(204).json({
            detail: "Company deleted successfully",
        });

    } catch (error) {
        res.status(404).json({ error: "Company not found" });
    }
};




exports.bulkDeleteCompany = async (req, res) => {
    try {
        const { ids } = req.body;

        if (!Array.isArray(ids)) {
            return res.status(400).json({ detail: "Invalid ids" });
        }

        await prisma.company.deleteMany({
            where: {
                id: { in: ids },
            },
        });

        res.json({ detail: "Companies deleted successfully" });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}; 