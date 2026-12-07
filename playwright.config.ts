import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
const MOCK_PORT = 3999;

/**
 * Testes de ponta a ponta contra o build de produção (rode `npm run build` antes).
 * A API do Gemini é substituída por um servidor simulado (e2e/mock-gemini.mjs),
 * então o fluxo completo, inclusive o streaming, roda sem rede e sem chave real.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'off',
    ...devices['Desktop Chrome'],
    viewport: { width: 1400, height: 1000 },
    locale: 'pt-BR',
  },
  webServer: [
    {
      command: 'node e2e/mock-gemini.mjs',
      port: MOCK_PORT,
      env: { MOCK_GEMINI_PORT: String(MOCK_PORT) },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npx next start -p ${PORT}`,
      port: PORT,
      env: {
        GEMINI_API_KEY: 'test-key',
        GEMINI_API_BASE: `http://127.0.0.1:${MOCK_PORT}/v1beta`,
        GEMINI_MODELS: 'mock-flash',
        RATE_LIMIT_PER_HOUR: '1000',
      },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
