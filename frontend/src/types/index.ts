export interface User {
  id: string
  name: string
  email: string
  created_at: string
  role: 'user' | 'admin'
}

export interface OtpSent {
  message: string
  email: string
  cooldown_seconds: number
  expires_in_seconds: number
}
