export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";
export type VegType = "veg" | "egg" | "nonveg";
export interface UserProfile { diet: Diet; allergens: string[]; city: string; budget: number; address?: string }
export interface Restaurant { id: string; name: string; city: string; cuisine: string; description: string; lat: number; lng: number; rating: number; open_hours: string; is_open: boolean; price_band: number }
export interface Dish { id: string; restaurant_id: string; name: string; veg_type: VegType; jain_friendly: boolean; spice_level: number; allergens: string[]; price: number; prep_minutes: number; rating: number }
export interface CartLine { dishId: string; quantity: number }
export const normalizeAllergen = (value: string) => value.trim().toLowerCase().replace(/[ -]/g, "_");
export function isDietCompatible(diet: Diet, dish: Dish): boolean {
  if (diet === "veg" || diet === "jain") return dish.veg_type === "veg" && (diet !== "jain" || dish.jain_friendly);
  if (diet === "eggetarian") return dish.veg_type !== "nonveg";
  return true;
}
export function violatesAllergens(profile: UserProfile, dish: Dish): boolean {
  const blocked = new Set(profile.allergens.map(normalizeAllergen));
  return dish.allergens.some(a => blocked.has(normalizeAllergen(a)));
}
