import { defineConfig } from '@playwright/test'
// Uses the Chrome that is already on the computer. Build first: npm run build
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 4, timeout: 30_000, reporter: 'list', outputDir: 'test-results',
  use: { channel: 'chrome', baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'Asia/Dhaka' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: true },
})
