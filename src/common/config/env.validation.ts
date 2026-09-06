// cotebek/src/common/config/env.validation.ts
import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  // App
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),

  // Database
  DATABASE_URL: Joi.string().uri().required(),

  // JWT
  JWT_SECRET: Joi.string().min(32).required(),

  // Google OAuth
  GOOGLE_CLIENT_ID: Joi.string().required(),

  // CORS — wajib di production, optional (default '*') di dev/test
  ALLOWED_ORIGINS: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),

  SWAGGER_USER: Joi.string().optional(),
  SWAGGER_PASS: Joi.string().optional(),

  // Superadmin allowlist — comma-separated emails, wajib di production
  SUPERADMIN_EMAILS: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),

  VAPID_PUBLIC_KEY: Joi.string().required(),
  VAPID_PRIVATE_KEY: Joi.string().required(),
  VAPID_SUBJECT: Joi.string()
    .uri({ scheme: ['mailto', 'https'] })
    .required(),
});
