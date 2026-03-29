export interface Game {
  id: string
  pinned_lat: number | null
  pinned_lng: number | null
  boundary_polygon: [number, number][]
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
  created_at: string
}

export interface Session {
  teamId: string
  seekerId: string
  displayName: string
  teamName: string
}
