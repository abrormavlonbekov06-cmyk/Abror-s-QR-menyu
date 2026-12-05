const express = require("express");
const router = express.Router();
const restaurantController = require("../controllers/restaurantController");
const { auth, requireRole } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.get("/", auth, restaurantController.getRestaurants);
router.post("/", auth, requireRole("admin", "superadmin"), upload.fields([{ name: "logo", maxCount: 1 }, { name: "cover", maxCount: 1 }]), restaurantController.createRestaurant);
router.put("/:id", auth, upload.fields([{ name: "logo", maxCount: 1 }, { name: "cover", maxCount: 1 }]), restaurantController.updateRestaurant);
router.delete("/:id", auth, restaurantController.deleteRestaurant);
router.post("/:id/qr", auth, restaurantController.generateQR);
router.get("/:id/qr", auth, restaurantController.downloadQR);

module.exports = router;
