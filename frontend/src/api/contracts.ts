export interface User {
  id: string
  name: string
  email: string
}

export interface SignUpRequest {
  email: string
  name: string
  password: string
}

export interface SignInRequest {
  email: string
  password: string
}

export interface SignInResponse {
  accessToken: string
  user: User
}
