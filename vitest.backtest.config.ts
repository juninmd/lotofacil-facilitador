import { defineConfig } from 'vitest/config'

// Dedicated config for the real-data backtest (network-bound, non-deterministic).
// Run with: npm run test:backtest
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.bench.test.ts'],
    // Benches do mesmo relatório leem e regravam o arquivo: em paralelo, um apaga o do outro.
    fileParallelism: false,
    testTimeout: 600_000,
  },
})
