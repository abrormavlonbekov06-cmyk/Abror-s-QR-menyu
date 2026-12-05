const { readDB } = require("../config/db");

exports.getStats = async (req, res) => {
  const db = await readDB();
  const isSuper = req.user.role === "superadmin";

  const userRestaurants = isSuper
    ? db.restaurants.filter(r => r.is_active !== false)
    : db.restaurants.filter(r => r.admin_id === req.user.id && r.is_active !== false);

  const restaurantIds = new Set(userRestaurants.map(r => r.id));

  const userCategories = db.categories.filter(c => restaurantIds.has(c.restaurant_id) && c.is_active !== false);
  const categoryIds = new Set(userCategories.map(c => c.id));

  const userItems = db.menuItems.filter(i => categoryIds.has(i.category_id));
  const popularCount = userItems.filter(i => i.is_popular).length;

  const firstRestaurant = userRestaurants[0] || null;

  res.json({
    success: true,
    data: {
      restaurantsCount: userRestaurants.length,
      categoriesCount: userCategories.length,
      itemsCount: userItems.length,
      popularCount: popularCount,
      primaryRestaurant: firstRestaurant ? { id: firstRestaurant.id, name: firstRestaurant.name } : null,
      recentItems: userItems.slice(-5).reverse()
    },
    message: "Statistika"
  });
};
