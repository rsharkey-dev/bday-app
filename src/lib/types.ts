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

export interface Message {
  id: string
  game_id: string
  seeker_id: string | null
  display_name: string
  body: string
  created_at: string
}
