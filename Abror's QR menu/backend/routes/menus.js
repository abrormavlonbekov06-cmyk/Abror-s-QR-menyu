const express = require("express");
const router = express.Router();
const menuController = require("../controllers/menuController");
const { auth, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/categories/:cid/items", auth, menuController.getItems);
router.post("/categories/:cid/items", auth, requireRole("admin", "superadmin"), upload.single("image"), menuController.createItem);
router.put("/categories/:cid/items/:id", auth, upload.single("image"), menuController.updateItem);
router.delete("/categories/:cid/items/:id", auth, menuController.deleteItem);
router.patch("/categories/:cid/items/:id/toggle", auth, menuController.toggleItem);

router.get("/public/menu/:restaurantId", menuController.publicMenu);
router.get("/public/menu/:restaurantId/categories", menuController.publicCategories);
router.get("/public/menu/:restaurantId/categories/:cid", menuController.publicCategoryItems);

module.exports = router;
