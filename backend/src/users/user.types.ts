export interface SafeUser {
  id: string;
  name: string;
  email: string;
}

export interface UserCredentials extends SafeUser {
  passwordHash: string;
}

export interface CreateUserRecord {
  email: string;
  name: string;
  passwordHash: string;
}
