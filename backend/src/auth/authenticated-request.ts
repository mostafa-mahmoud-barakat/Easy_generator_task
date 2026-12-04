export interface AuthenticatedIdentity {
  id: string;
  tokenId: string;
}

export interface AuthenticatedRequest {
  headers: {
    authorization?: string | string[];
  };
  user?: AuthenticatedIdentity;
}

export interface AccessTokenPayload {
  sub: string;
  tokenId?: unknown;
}

export interface SignInResponse {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export function isMongoObjectId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value);
}
