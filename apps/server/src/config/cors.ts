import type { FastifyCorsOptions } from '@fastify/cors';

/** 允许配置的多个前端来源；包含 * 时放开全部来源（仅建议本地开发使用） */
export function buildCorsOptions(origins: string[]): FastifyCorsOptions {
  if (origins.includes('*')) {
    return { origin: true, credentials: true };
  }
  return {
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  };
}
