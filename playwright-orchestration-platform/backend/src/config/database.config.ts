



import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT, 10) || 5432,
  username: process.env.DATABASE_USERNAME || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  name: process.env.DATABASE_NAME || 'playwright_orchestration',
  ssl: process.env.DATABASE_SSL === 'true',
  synchronize: process.env.DATABASE_SYNCHRONIZE === 'true',
  logging: process.env.DATABASE_LOGGING === 'true',
  maxConnections: parseInt(process.env.DATABASE_MAX_CONNECTIONS, 10) || 20,
  acquireTimeout: parseInt(process.env.DATABASE_ACQUIRE_TIMEOUT, 10) || 60000,
  timeout: parseInt(process.env.DATABASE_TIMEOUT, 10) || 60000,
}));




