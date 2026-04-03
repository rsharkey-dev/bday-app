// Phase 0 = no storm; multiplier at index i applies to phase i
// Phase 1 = full boundary radius, phases 2–7 shrink, phase 8 = final 25m
export const STORM_PHASE_MULTIPLIERS = [0, 1.0, 0.8, 0.6, 0.45, 0.3, 0.2, 0.1, 0]
export const STORM_FINAL_RADIUS = 25 // meters
export const STORM_MAX_PHASE = 8

function toRad(deg: number) {
  return (deg * Math.PI) / 180
}

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

/** Compute the bounding circle of the boundary polygon (centroid + max vertex distance). */
export function boundingRadius(boundary: [number, number][]): {
  centerLat: number
  centerLng: number
  radius: number
} {
  const centerLat = boundary.reduce((s, p) => s + p[0], 0) / boundary.length
  const centerLng = boundary.reduce((s, p) => s + p[1], 0) / boundary.length
  const radius = Math.max(...boundary.map((p) => haversine(centerLat, centerLng, p[0], p[1])))
  return { centerLat, centerLng, radius }
}

/** Pick a random point within maxOffset meters of the given location. */
export function randomCenterAroundAdmin(
  adminLat: number,
  adminLng: number,
  circleRadius: number,
): { centerLat: number; centerLng: number } {
  const maxOffset = circleRadius * 0.4
  const bearing = Math.random() * 2 * Math.PI
  const distance = Math.random() * maxOffset

  // Approx conversion: 1 degree lat ≈ 111320 m
  const dLat = (distance * Math.cos(bearing)) / 111320
  const dLng = (distance * Math.sin(bearing)) / (111320 * Math.cos(toRad(adminLat)))

  return { centerLat: adminLat + dLat, centerLng: adminLng + dLng }
}
