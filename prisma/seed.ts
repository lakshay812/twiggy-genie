import { PrismaClient } from "@prisma/client";
import restaurants from "../dataset/restaurants.json" with { type: "json" };
import dishes from "../dataset/dishes.json" with { type: "json" };
const db = new PrismaClient();
async function main() {
  for (const r of restaurants) await db.restaurant.upsert({ where: { id: r.id }, update: {}, create: { id:r.id,name:r.name,city:r.city,cuisine:r.cuisine,description:r.description,lat:r.lat,lng:r.lng,rating:r.rating,openHours:r.open_hours,isOpen:r.is_open,priceBand:r.price_band } });
  for (const d of dishes) await db.dish.upsert({ where: { id:d.id }, update: {}, create: { id:d.id,restaurantId:d.restaurant_id,name:d.name,vegType:d.veg_type,jainFriendly:d.jain_friendly,spiceLevel:d.spice_level,allergens:d.allergens,price:d.price,prepMinutes:d.prep_minutes,rating:d.rating } });
  console.log(`Seeded ${restaurants.length} restaurants and ${dishes.length} dishes.`);
}
main().finally(() => db.$disconnect());
