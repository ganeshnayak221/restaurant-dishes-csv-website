import type { City } from './types'

/** City-centre fallback coordinates, used when a diner has no saved address. */
export const CITY_CENTRE: Record<City, { lat: number; lng: number }> = {
  Bengaluru: { lat: 12.9716, lng: 77.5946 },
  Mumbai: { lat: 19.076, lng: 72.8777 },
  Delhi: { lat: 28.6139, lng: 77.209 },
  Hyderabad: { lat: 17.385, lng: 78.4867 },
  Chennai: { lat: 13.0827, lng: 80.2707 },
  Pune: { lat: 18.5204, lng: 73.8567 },
}

/** Average door-to-door courier speed on Indian city roads, in km/h. */
export const AVG_TRAVEL_KMPH = 22
const MIN_TRAVEL_MINUTES = 5

export interface Point {
  lat: number
  lng: number
}

export function distanceKm(a: Point, b: Point): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h))
}

export function travelMinutes(km: number): number {
  return Math.max(MIN_TRAVEL_MINUTES, Math.round((km / AVG_TRAVEL_KMPH) * 60))
}

/** Delivery ETA = dish prep time + travel time from the kitchen to the city centre. */
export function etaFor(prepMinutes: number, kitchen: Point, city: string): number {
  const centre = CITY_CENTRE[city as City]
  const travel = centre ? travelMinutes(distanceKm(kitchen, centre)) : 12
  return prepMinutes + travel
}
