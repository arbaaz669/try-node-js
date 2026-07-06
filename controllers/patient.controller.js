const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { DEFAULT_LIMIT } = require("../config/pagination")


// GET /patients
exports.getPatients = async (req, res) => {
  const { search, page = 1 } = req.query;

  const where = {
    status: { not: "deleted" },
    ...(search && {
      OR: [
        { patient_name: { contains: search, mode: "insensitive" } },
        { patient_email: { contains: search, mode: "insensitive" } },
        { patient_mobile: { contains: search } },
      ],
    }),
  };

  const patients = await prisma.patientProfile.findMany({
    where,
    orderBy: { created_at: "desc" },
  });

  const total = await prisma.patientProfile.count({ where });
  const totalPages = Math.ceil(total / Number(DEFAULT_LIMIT));

  return res.json({
    count: total,
    page_size: DEFAULT_LIMIT,
    current_page: Number(page),
    results: patients,
    totalPages,
  });
};



exports.createPatient = async (req, res) => {
  const {
    patient_name,
    patient_email,
    patient_mobile,
    gender,
    private_note,
    date_of_birth,
    blood_group,
    identity_type,
    identity_number,
    marital_status,
    nationality,
    family_relation,
    allowed_email,
    allowed_whatsapp,
    allowed_calls,
    allowed_sms,
    allergies,
    medications,
    medical_conditions,
    wallet_amount,
    tags,
    status,
    guardianId,
    addresses = [],
    documents = []
  } = req.body;
  try {
    const result = await prisma.$transaction(async (tx) => {
      // create patient
      const patient = await tx.patientProfile.create({
        data: {
          patient_name,
          patient_email,
          patient_mobile,
          gender: gender || null,
          private_note: private_note || null,
          date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
          blood_group: blood_group || null,
          identity_type: identity_type || null,
          identity_number: identity_number || null,
          marital_status: marital_status || null,
          nationality: nationality || null,
          family_relation: family_relation || null,
          allowed_email: allowed_email ?? true,
          allowed_whatsapp: allowed_whatsapp ?? true,
          allowed_calls: allowed_calls ?? true,
          allowed_sms: allowed_sms ?? true,
          allergies: allergies || [],
          medications: medications || [],
          medical_conditions: medical_conditions || [],
          wallet_amount: wallet_amount ?? 0,
          tags: tags || [],
          status: status || "active",
          guardianId: guardianId || null,
        },
      });

      // generate MRN like Django
      await tx.patientProfile.update({
        where: { id: patient.id },
        data: { mrn: `MRN-${patient.id}` },
      });

      // create addresses
      for (const addr of addresses) {
        const addrData = {
          address_type: addr.address_type,
          line1: addr.line1,
          line2: addr.line2,
          city: addr.city,
          state: addr.state,
          country: addr.country,
          map_link: addr.map_link,
          address_mobile: addr.address_mobile,
          is_primary: addr.is_primary ?? false,
          is_active: addr.is_active ?? true,
        };
        if (addr.is_primary) {
          await tx.patientAddress.updateMany({
            where: {
              patientId: patient.id,
              is_primary: true,
            },
            data: { is_primary: false },
          });
        }

        await tx.patientAddress.create({
          data: {
            ...addrData,
            patientId: patient.id,
          },
        });
      }

      // create documents
      for (const doc of documents) {
        await tx.patientDocument.create({
          data: {
            ...doc,
            patientId: patient.id,
          },
        });
      }

      return patient;
    });

    res.status(201).json({
      message: "Patient created",
      id: result.id,
    });
  } catch (err) {
    res.status(400).json({
      error: err.message,
    });
  }
};


exports.getPatientDetail = async (req, res) => {
  const { id } = req.params;

  const patient = await prisma.patientProfile.findUnique({
    where: { id: Number(id) },
    include: {
      addresses: true,
      documents: true,
      consultations: true,
      transactions: true,
      dependents: true,
    },
  });

  if (!patient) {
    return res.status(404).json({ message: "Not found" });
  }

  res.json(patient);
};

exports.updatePatient = async (req, res) => {
  const { id } = req.params
  const {
    patient_name,
    patient_email,
    patient_mobile,
    gender,
    private_note,
    date_of_birth,
    blood_group,
    identity_type,
    identity_number,
    marital_status,
    nationality,
    family_relation,
    allowed_email,
    allowed_whatsapp,
    allowed_calls,
    allowed_sms,
    allergies,
    medications,
    medical_conditions,
    wallet_amount,
    tags,
    status,
    guardianId,
    addresses = [],
    documents = [],
  } = req.body;
  await prisma.$transaction(async (tx)=>{
    const existingAddresses = await tx.patientAddress.findMany({
      where:{patientId:patient.id}
    })
    const existingIds = existingAddresses.map((a) => a.id)
    const incomingIds = addresses.map((a) => a.id)
    const toDelete = existingIds.filter((eid) => incomingIds.include(eid))
  })
}
exports.updatePatient = async (req, res) => {
  const { id } = req.params;

  const {
    patient_name,
    patient_email,
    patient_mobile,
    gender,
    private_note,
    date_of_birth,
    blood_group,
    identity_type,
    identity_number,
    marital_status,
    nationality,
    family_relation,
    allowed_email,
    allowed_whatsapp,
    allowed_calls,
    allowed_sms,
    allergies,
    medications,
    medical_conditions,
    wallet_amount,
    tags,
    status,
    guardianId,
    addresses = [],
    documents = [],
  } = req.body;

  try {
    await prisma.$transaction(async (tx) => {
      // ✅ normalize + safe update (only defined fields)
      const updateData = {
        ...(patient_name !== undefined && { patient_name }),
        ...(patient_email !== undefined && { patient_email }),
        ...(patient_mobile !== undefined && { patient_mobile }),

        ...(gender !== undefined && { gender: gender || null }),
        ...(private_note !== undefined && { private_note: private_note || null }),

        ...(date_of_birth !== undefined && {
          date_of_birth: date_of_birth ? new Date(date_of_birth) : null,
        }),

        ...(blood_group !== undefined && { blood_group: blood_group || null }),
        ...(identity_type !== undefined && { identity_type: identity_type || null }),
        ...(identity_number !== undefined && { identity_number: identity_number || null }),
        ...(marital_status !== undefined && { marital_status: marital_status || null }),
        ...(nationality !== undefined && { nationality: nationality || null }),

        ...(family_relation !== undefined && { family_relation: family_relation || null }),

        ...(allowed_email !== undefined && { allowed_email }),
        ...(allowed_whatsapp !== undefined && { allowed_whatsapp }),
        ...(allowed_calls !== undefined && { allowed_calls }),
        ...(allowed_sms !== undefined && { allowed_sms }),

        ...(allergies !== undefined && { allergies: allergies || [] }),
        ...(medications !== undefined && { medications: medications || [] }),
        ...(medical_conditions !== undefined && {
          medical_conditions: medical_conditions || [],
        }),

        ...(wallet_amount !== undefined && { wallet_amount }),
        ...(tags !== undefined && { tags: tags || [] }),
        ...(status !== undefined && { status }),

        ...(guardianId !== undefined && { guardianId: guardianId || null }),
      };

      const patient = await tx.patientProfile.update({
        where: { id: Number(id) },
        data: updateData,
      });

      // =========================
      // ✅ ADDRESS HANDLING
      // =========================

      const existingAddresses = await tx.patientAddress.findMany({
        where: { patientId: patient.id },
      });

      const existingIds = existingAddresses.map((a) => a.id);
      const incomingIds = addresses.map((a) => a.id).filter(Boolean);

      // delete removed addresses
      const toDelete = existingIds.filter((eid) => !incomingIds.includes(eid));

      if (toDelete.length) {
        await tx.patientAddress.deleteMany({
          where: { id: { in: toDelete } },
        });
      }

      // handle primary logic
      if (addresses.some((a) => a.is_primary)) {
        await tx.patientAddress.updateMany({
          where: { patientId: patient.id },
          data: { is_primary: false },
        });
      }

      // upsert addresses
      for (const addr of addresses) {
        const addrData = {
          address_type: addr.address_type,
          line1: addr.line1,
          line2: addr.line2,
          city: addr.city,
          state: addr.state,
          country: addr.country,
          map_link: addr.map_link,
          address_mobile: addr.address_mobile,
          is_primary: addr.is_primary ?? false,
          is_active: addr.is_active ?? true,
        };

        if (addr.id) {
          await tx.patientAddress.update({
            where: { id: addr.id },
            data: addrData,
          });
        } else {
          await tx.patientAddress.create({
            data: {
              ...addrData,
              patientId: patient.id,
            },
          });
        }
      }

      // =========================
      // ✅ DOCUMENT HANDLING
      // =========================

      const existingDocs = await tx.patientDocument.findMany({
        where: { patientId: patient.id },
      });

      const existingDocIds = existingDocs.map((d) => d.id);
      const incomingDocIds = documents.map((d) => d.id).filter(Boolean);

      const docsToDelete = existingDocIds.filter(
        (id) => !incomingDocIds.includes(id)
      );

      if (docsToDelete.length) {
        await tx.patientDocument.deleteMany({
          where: { id: { in: docsToDelete } },
        });
      }

      for (const doc of documents) {
        if (doc.id) {
          await tx.patientDocument.update({
            where: { id: doc.id },
            data: doc,
          });
        } else {
          await tx.patientDocument.create({
            data: {
              ...doc,
              patientId: patient.id,
            },
          });
        }
      }
    });

    res.json({ message: "Patient updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
};


exports.deletePatient = async (req, res) => {
  const { id } = req.params;

  await prisma.patientProfile.update({
    where: { id: Number(id) },
    data: { status: "deleted" },
  });

  res.json({ message: "Deleted successfully" });
};

exports.deletePatients = async (req, res) => {
  const { ids } = req.body;

  await prisma.patientProfile.updateMany({
    where: { id: { in: ids } },
    data: { status: "deleted" },
  });

  res.json({ message: "Deleted successfully" });
};