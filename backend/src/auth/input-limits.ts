export const EMAIL_MAX_LENGTH = 254;

export const NAME_MIN_LENGTH = 3;

export const NAME_MAX_LENGTH = 100;

export const PASSWORD_MIN_LENGTH = 8;

export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_COMPLEXITY_PATTERN =
  /^(?=.*\p{L})(?=.*\d)(?=.*[^\p{L}\d\s]).+$/u;
