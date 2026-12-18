import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
    locale: 'ru-RU'
  },
  projects: [
    {
      name: 'webkit-workout',
      grep: /keeps the timer|Workout safety/,
      use: { ...devices['iPhone 14'], browserName: 'webkit' }
    },
    {
      name: 'iphone-14',
      use: {
        ...devices['iPhone 14'],
        browserName: 'chromium'
      }
    },
    {
      name: 'iphone-se-320',
      use: {
        viewport: { width: 320, height: 568 },
        hasTouch: true,
        isMobile: true,
        browserName: 'chromium'
      }
    }
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 60000
  }
});
