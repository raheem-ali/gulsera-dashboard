// Delivery charges: every seller sets their own charge for each city.
//
// A seller's settings:
//   rates       city -> charge in PKR. null = the shop does not deliver there.
//   otherCities charge for any city not in the list (null = no delivery).
//   freeFrom    optional: free delivery when that shop's items reach this amount.
//   days        delivery time the shop promises, e.g. "2–4 days".
//
// The backend should send these with each seller (GET /sellers) and check the
// charge again when the order is placed. Sellers edit them in their dashboard
// (preview page: /seller/delivery, saved in this browser only).

export const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Hyderabad", "Quetta", "Sialkot"];
export const OTHER_CITY = "Other city";

export type DeliverySettings = {
  rates: Record<string, number | null>;
  otherCities: number | null;
  freeFrom?: number | null;
  days: string;
};

export type DeliveryQuote = { available: true; fee: number; free: boolean; days: string } | { available: false };

/** Charge one seller asks for delivering their items (worth `subtotal`) to `city`. */
export function quote(s: DeliverySettings, city: string, subtotal: number): DeliveryQuote {
  const listed = Object.prototype.hasOwnProperty.call(s.rates, city);
  const base = listed ? s.rates[city] : s.otherCities;
  if (base === null || base === undefined) return { available: false };
  const free = !!s.freeFrom && subtotal >= s.freeFrom;
  return { available: true, fee: free ? 0 : base, free, days: s.days };
}

/** Lowest charge the seller has anywhere, for "Delivery from PKR …". */
export function cheapest(s: DeliverySettings): number | null {
  const all = [...Object.values(s.rates), s.otherCities].filter((v): v is number => typeof v === "number");
  return all.length ? Math.min(...all) : null;
}
