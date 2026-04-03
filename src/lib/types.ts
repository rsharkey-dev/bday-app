export interface Game {
  id: string
  pinned_lat: number | null
  pinned_lng: number | null
  boundary_polygon: [number, number][]
  circle_phase: number
  circle_center_lat: number | null
  circle_center_lng: number | null
  circle_radius: number | null
  created_at: string
}

export interface Team {
  id: string
  game_id: string
  name: string
  join_code: string
  can_ping: boolean
  created_at: string
}

export interface Seeker {
  id: string
  team_id: string
  display_name: string
  created_at: string
}

export interface Ping {
  id: string
  team_id: string
  seeker_id: string | null
  lat: number
  lng: number
  distance: number
  power_id: string | null
  power_effect: PowerEffect | null
  created_at: string
}

export type PowerEffect =
  | { kind: 'fake_distance'; value: number }
  | { kind: 'add_direction' }
  | { kind: 'uno_reverse' }
  | { kind: 'scrambled' }
  | { kind: 'overshield' }
  | { kind: 'sticky_fingers' }
  | { kind: 'uav' }

export interface TeamShield {
  id: string
  team_id: string
  inventory_id: string
  power_id: string
  consumed: boolean
  consumed_by_inventory_id: string | null
  created_at: string
}

export interface PowerDefinition {
  id: string
  slug: string
  name: string
  description: string
  type: 'positive' | 'negative'
  effect: PowerEffect
  created_at: string
}

export interface TeamPowerInventory {
  id: string
  team_id: string
  power_id: string
  used: boolean
  created_at: string
}

export interface TeamPingQueue {
  id: string
  team_id: string
  power_id: string
  granted_by_team_id: string | null
  inventory_id: string
  position: number
  consumed: boolean
  consumed_at: string | null
  ping_id: string | null
  created_at: string
}

export interface Session {
  teamId: string
  seekerId: string
  displayName: string
  teamName: string
}

export interface Photo {
  id: string
  team_id: string
  seeker_id: string | null
  seeker_name: string
  lat: number
  lng: number
  storage_path: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export type TeamPowerInventoryWithDef = TeamPowerInventory & { power_definitions: PowerDefinition }
export type TeamPingQueueWithDef = TeamPingQueue & { power_definitions: PowerDefinition }
export type TeamShieldWithDef = TeamShield & { power_definitions: PowerDefinition }

export interface PowerPickup {
  id: string
  game_id: string
  power_id: string
  lat: number
  lng: number
  claimed_by_team_id: string | null
  claimed_at: string | null
  created_at: string
}

export interface Message {
  id: string
  game_id: string
  seeker_id: string | null
  display_name: string
  body: string
  created_at: string
}
