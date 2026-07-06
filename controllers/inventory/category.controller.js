const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const saveBase64Image = require('../../utils/saveBase64Image');
const { DEFAULT_LIMIT } = require("../../config/pagination")

const categoryListCreate = async (req, res) => {
  try {
    const method = req.method;
    const permissions = req.user.permissions || [];

    // ============================
    // ✅ GET (LIST)
    // ============================
    if (method === 'GET') {

      if (!permissions.includes('inventory.category.view')) {
        return res.status(403).json({ detail: "No permission" });
      }

      const {
        name,
        status,
        code,
        sort,
        parent_ids,
        created_at_from,
        created_at_to,
        page = 1,
        limit = DEFAULT_LIMIT
      } = req.query;

      let where = {};

      if (name) {
        where.name = { contains: name, mode: 'insensitive' };
      }

      if (status) {
        where.status = status;
      }

      if (code) {
        where.code = { contains: code };
      }

      if (created_at_from || created_at_to) {
        where.created_at = {};
        if (created_at_from) where.created_at.gte = new Date(created_at_from);
        if (created_at_to) where.created_at.lte = new Date(created_at_to);
      }

      if (parent_ids) {
        const ids = parent_ids.split(',').map(id => Number(id));
        where.parentId = { in: ids };
      }

      const orderBy = sort ? { [sort]: 'asc' } : { created_at: 'desc' };

      const categories = await prisma.category.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: Number(limit),
      });

      const total = await prisma.category.count({ where });
      const totalPages = Math.ceil(total / Number(limit));
      return res.json({
        count: total,
        page_size: limit,
        current_page: Number(page),
        results: categories,
        totalPages,
      });
    }

    // ============================
    // ✅ POST (CREATE)
    // ============================
    if (method === 'POST') {

      if (!permissions.includes('inventory.category.add')) {
        return res.status(403).json({ detail: "No permission" });
      }

      const data = req.body;
      const parentId = data.parent || null
      const thumbnail = saveBase64Image(data.thumbnail, 'uploads/categories');
      const banner = saveBase64Image(data.banner, 'uploads/categories');
      const icon = saveBase64Image(data.icon, 'uploads/categories');
      const category = await prisma.category.create({
        data: {
          name: data.name,
          code: data.code,
          description: data.description,
          status: data.status || "active",
          parentId, parentId,
          sort_order: Number(data.sort_order) || 0,
          thumbnail,
          banner,
          icon,
        }
      });

      return res.status(201).json({
        detail: "Category created successfully",
        category
      });
    }

    // ============================
    // ✅ DELETE (BULK)
    // ============================
    if (method === 'DELETE') {

      if (!permissions.includes('inventory.category.delete')) {
        return res.status(403).json({ detail: "No permission" });
      }

      const { ids } = req.body;

      if (!Array.isArray(ids)) {
        return res.status(400).json({ detail: "Invalid ids" });
      }

      const deleted = await prisma.category.deleteMany({
        where: {
          id: { in: ids }
        }
      });

      return res.json({
        detail: `Deleted ${deleted.count} categories`
      });
    }

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};
const categoryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const permissions = req.user.permissions || [];
    const category = await prisma.category.findUnique({
      where: { id: Number(id) },
      include: {
        parent: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!category) {
      return res.status(404).json({ detail: "Category not found" });
    }

    // ✅ GET
    if (req.method === 'GET') {
      const response = {
        ...category,
        parent_name: category?.parent?.name || "No Parent",
      };
      return res.json(response);
    }

    if (req.method === 'PATCH') {
      if (!permissions.includes('inventory.category.change')) {
        return res.status(403).json({ detail: "No permission" });
      }

      const data = req.body;

      // ✅ handle images properly
      const thumbnail = data.thumbnail
        ? saveBase64Image(data.thumbnail, 'uploads/categories')
        : undefined;

      const banner = data.banner
        ? saveBase64Image(data.banner, 'uploads/categories')
        : undefined;

      const icon = data.icon
        ? saveBase64Image(data.icon, 'uploads/categories')
        : undefined;

      // ✅ clean numeric conversion
      const sort_order = data.sort_order !== undefined
        ? Number(data.sort_order)
        : undefined;

      // ✅ parentId fix
      const parentId = data.parent ? Number(data.parent) : null;

      // ✅ build safe update object (IMPORTANT)
      const updateData = {
        ...(data.name && { name: data.name }),
        ...(data.code && { code: data.code }),
        ...(data.description && { description: data.description }),

        ...(sort_order !== undefined && !isNaN(sort_order) && { sort_order }),

        parentId,

        ...(thumbnail && { thumbnail }),
        ...(banner && { banner }),
        ...(icon && { icon }),
      };

      const updated = await prisma.category.update({
        where: { id: Number(id) },
        data: updateData
      });

      return res.json({
        detail: "Updated successfully",
        data: updated
      });
    }

    // ✅ DELETE
    if (req.method === 'DELETE') {

      if (!permissions.includes('inventory.category.delete')) {
        return res.status(403).json({ detail: "No permission" });
      }

      await prisma.category.delete({
        where: { id: Number(id) }
      });

      return res.json({
        detail: "Deleted successfully"
      });
    }

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const categoryNames = async (req, res) => {
  try {
    let where = {
      status: 'active'
    };

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return res.json(categories);

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
module.exports = { categoryListCreate, categoryDetail, categoryNames };