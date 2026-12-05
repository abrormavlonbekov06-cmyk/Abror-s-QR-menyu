const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { auth, requireRole } = require("../middleware/auth");

router.get("/", auth, requireRole("superadmin"), adminController.getAdmins);
router.post("/", auth, requireRole("superadmin"), adminController.createAdmin);
router.get("/:id", auth, requireRole("superadmin"), adminController.getAdmin);
router.put("/:id", auth, requireRole("superadmin"), adminController.updateAdmin);
router.delete("/:id", auth, requireRole("superadmin"), adminController.deleteAdmin);
router.patch("/:id/toggle", auth, requireRole("superadmin"), adminController.toggleAdmin);

module.exports = router;
