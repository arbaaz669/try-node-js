const express = require("express")
const controller = require('../controllers/patient.controller');

const router = express.Router();

// list + filters
router.get("/", controller.getPatients);

// simple list search
router.get("/list", controller.getPatients);

// search endpoints
router.get("/search", controller.getPatients);
router.get("/primary-search", controller.getPatients);

// create
router.post("/", controller.createPatient);

// bulk delete
router.delete("/", controller.deletePatients);

// detail
router.get("/:id", controller.getPatientDetail);
router.patch("/:id", controller.updatePatient);
router.delete("/:id", controller.deletePatient);
router.delete("bulk/delete/", controller.deletePatients);

// extra
// router.get("/:id/ads", controller.getPatientAds);
// router.get("/:id/callbacks", controller.getPatientCallbacks);

module.exports = router;