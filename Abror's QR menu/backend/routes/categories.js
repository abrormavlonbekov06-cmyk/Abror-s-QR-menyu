const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/categoryController");
const { auth, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/restaurants/:rid/categories", auth, categoryController.getCategories);
router.post("/restaurants/:rid/categories", auth, requireRole("admin", "superadmin"), upload.single("image"), categoryController.createCategory);
router.put("/restaurants/:rid/categories/:id", auth, upload.single("image"), categoryController.updateCategory);
router.delete("/restaurants/:rid/categories/:id", auth, categoryController.deleteCategory);
router.patch("/restaurants/:rid/categories/reorder", auth, categoryController.reorderCategories);

module.exports = router;
