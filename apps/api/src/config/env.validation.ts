type NodeEnv = 'development' | 'test' | 'production';

export type EnvConfig = {
  NODE_ENV: NodeEnv;
  PORT: number;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  WEB_ORIGIN?: string;
};

const nodeEnvironments = new Set<NodeEnv>(['development', 'test', 'production']);

function readRequired(config: Record<string, unknown>, key: keyof EnvConfig): string {
  const value = config[key];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const nodeEnv = readRequired(config, 'NODE_ENV');
  const portValue = readRequired(config, 'PORT');
  const port = Number(portValue);

  if (!nodeEnvironments.has(nodeEnv as NodeEnv)) {
    throw new Error('NODE_ENV must be one of: development, test, production');
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('PORT must be a valid TCP port number');
  }

  const webOrigin = config.WEB_ORIGIN;

  return {
    NODE_ENV: nodeEnv as NodeEnv,
    PORT: port,
    DATABASE_URL: readRequired(config, 'DATABASE_URL'),
    JWT_ACCESS_SECRET: readRequired(config, 'JWT_ACCESS_SECRET'),
    JWT_REFRESH_SECRET: readRequired(config, 'JWT_REFRESH_SECRET'),
    JWT_ACCESS_EXPIRES_IN: readRequired(config, 'JWT_ACCESS_EXPIRES_IN'),
    JWT_REFRESH_EXPIRES_IN: readRequired(config, 'JWT_REFRESH_EXPIRES_IN'),
    WEB_ORIGIN: typeof webOrigin === 'string' && webOrigin.length > 0 ? webOrigin : undefined,
  };
}
