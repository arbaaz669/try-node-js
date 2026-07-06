const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { DEFAULT_LIMIT } = require("../../config/pagination")


exports.getAttributes = async (req, res) => {
  try {
    const {
      name,
      status,
      domain,
      sort,
      created_at_from,
      created_at_to,
      page = 1,
      limit = DEFAULT_LIMIT
    } = req.query;

    let where = {};

    if (name) {
      where.name = { contains: name, mode: 'insensitive' };
    }

    if (status === 'active') where.is_public = true;
    if (status === 'inactive') where.is_public = false;

    if (domain) {
      where.domain_type = { contains: domain };
    }

    if (created_at_from || created_at_to) {
      where.created_at = {};
      if (created_at_from) where.created_at.gte = new Date(created_at_from);
      if (created_at_to) where.created_at.lte = new Date(created_at_to);
    }
    console.log(where)
    const attributes = await prisma.productAttribute.findMany({
      where,
      orderBy: sort ? { [sort]: 'asc' } : { created_at: 'desc' },
      skip: (page - 1) * Number(limit),
      take: Number(limit)
    });

    const total = attributes.count;
    const totalPages = Math.ceil(total / Number(limit));
    return res.json({
      count: total,
      page_size: limit,
      current_page: Number(page),
      results: attributes,
      totalPages,
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};


exports.createAttribute = async (req, res) => {
  try {
    await prisma.productAttribute.create({
      data: req.body
    });

    return res.status(201).json({
      detail: "Attribute Successfully Created"
    });

  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};


exports.deleteAttributes = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids)) {
      return res.status(400).json({ detail: "Invalid ids array" });
    }

    const result = await prisma.productAttribute.deleteMany({
      where: { id: { in: ids } }
    });

    return res.json({
      detail: `Successfully deleted ${result.count} Attributes`
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};


exports.getAttributeById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const attribute = await prisma.productAttribute.findUnique({
      where: { id }
    });

    if (!attribute) {
      return res.status(404).json({ detail: "Attribute Not Found" });
    }

    return res.json(attribute);

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};



exports.updateAttribute = async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.productAttribute.update({
      where: { id },
      data: req.body
    });

    return res.json({
      detail: "Attribute Update Successfully"
    });

  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};



exports.deleteAttribute = async (req, res) => {
  try {
    const id = Number(req.params.id);

    await prisma.productAttribute.delete({
      where: { id }
    });

    return res.json({
      detail: "Attribute Deleted Successfully"
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};



exports.getAttributeDropdown = async (req, res) => {
  try {
    const attributes = await prisma.productAttribute.findMany({
      select: {
        id: true,
        name: true,
        data_type: true
      }
    });

    return res.json(attributes);

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};