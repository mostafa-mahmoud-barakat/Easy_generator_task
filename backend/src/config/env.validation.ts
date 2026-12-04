import Joi from 'joi';

export const MIN_JWT_SECRET_LENGTH = 32;

const MONGODB_PROTOCOLS = new Set(['mongodb:', 'mongodb+srv:']);

export interface EnvironmentVariables {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  DATABASE_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: number;
  FRONTEND_URL: string;
}

export const environmentValidationOptions: Joi.ValidationOptions = {
  abortEarly: false,
  allowUnknown: true,
  convert: true,
};

function validationFailure(
  helpers: Joi.CustomHelpers,
  message: string,
): Joi.ErrorReport {
  return helpers.error('any.custom', { error: new Error(message) });
}

function validateDatabaseUrl(
  value: unknown,
  helpers: Joi.CustomHelpers,
): unknown {
  if (typeof value !== 'string') {
    return validationFailure(
      helpers,
      'DATABASE_URL must be a valid MongoDB connection string',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return validationFailure(
      helpers,
      'DATABASE_URL must be a valid MongoDB connection string',
    );
  }

  if (!MONGODB_PROTOCOLS.has(parsed.protocol)) {
    return validationFailure(
      helpers,
      'DATABASE_URL must use the mongodb or mongodb+srv protocol',
    );
  }

  const databaseName = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
  let decodedName = databaseName;
  try {
    decodedName = decodeURIComponent(databaseName).trim();
  } catch {
    return validationFailure(
      helpers,
      'DATABASE_URL must be a valid MongoDB connection string',
    );
  }

  if (decodedName.length === 0) {
    return validationFailure(
      helpers,
      'DATABASE_URL must include a database name',
    );
  }

  return value;
}

function validateFrontendUrl(
  value: unknown,
  helpers: Joi.CustomHelpers,
): unknown {
  if (typeof value !== 'string') {
    return validationFailure(
      helpers,
      'FRONTEND_URL must be an absolute http or https URL',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return validationFailure(
      helpers,
      'FRONTEND_URL must be an absolute http or https URL',
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return validationFailure(
      helpers,
      'FRONTEND_URL must be an absolute http or https URL',
    );
  }

  return value;
}

export const environmentValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .required()
    .messages({
      'any.required': 'NODE_ENV is required',
      'string.empty': 'NODE_ENV is required',
      'any.only': 'NODE_ENV must be development, production, or test',
    }),
  PORT: Joi.number().integer().min(1).max(65535).required().messages({
    'any.required': 'PORT is required',
    'number.base': 'PORT must be an integer between 1 and 65535',
    'number.integer': 'PORT must be an integer between 1 and 65535',
    'number.min': 'PORT must be an integer between 1 and 65535',
    'number.max': 'PORT must be an integer between 1 and 65535',
  }),
  DATABASE_URL: Joi.string().required().custom(validateDatabaseUrl).messages({
    'any.required': 'DATABASE_URL is required',
    'string.empty': 'DATABASE_URL is required',
    'any.custom': '{{#error.message}}',
  }),
  JWT_SECRET: Joi.string()
    .min(MIN_JWT_SECRET_LENGTH)
    .required()
    .messages({
      'any.required': 'JWT_SECRET is required',
      'string.empty': 'JWT_SECRET is required',
      'string.min': `JWT_SECRET must be at least ${MIN_JWT_SECRET_LENGTH} characters`,
    }),
  JWT_EXPIRES_IN: Joi.number().integer().positive().required().messages({
    'any.required': 'JWT_EXPIRES_IN is required',
    'number.base':
      'JWT_EXPIRES_IN must be a positive integer number of seconds',
    'number.integer':
      'JWT_EXPIRES_IN must be a positive integer number of seconds',
    'number.positive':
      'JWT_EXPIRES_IN must be a positive integer number of seconds',
  }),
  FRONTEND_URL: Joi.string().required().custom(validateFrontendUrl).messages({
    'any.required': 'FRONTEND_URL is required',
    'string.empty': 'FRONTEND_URL is required',
    'any.custom': '{{#error.message}}',
  }),
}).prefs({
  errors: {
    wrap: {
      label: false,
    },
  },
});

export function validateEnvironment(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const { error, value } = environmentValidationSchema.validate(
    config,
    environmentValidationOptions,
  ) as {
    error?: Joi.ValidationError;
    value: EnvironmentVariables;
  };

  if (error) {
    throw new Error(
      `Environment validation failed: ${formatValidationError(error)}`,
    );
  }

  return {
    NODE_ENV: value.NODE_ENV,
    PORT: value.PORT,
    DATABASE_URL: value.DATABASE_URL,
    JWT_SECRET: value.JWT_SECRET,
    JWT_EXPIRES_IN: value.JWT_EXPIRES_IN,
    FRONTEND_URL: value.FRONTEND_URL,
  };
}

function formatValidationError(error: Joi.ValidationError): string {
  return error.details
    .map((detail) =>
      redactSensitiveValue(detail.message, detail.context?.value),
    )
    .join('; ');
}

function redactSensitiveValue(message: string, value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) {
    return message;
  }

  return message.split(value).join('[redacted]');
}
