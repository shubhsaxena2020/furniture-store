import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3217";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 1,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", actionTimeout: 20_000, navigationTimeout: 60_000, launchOptions: { args: process.env.PW_GPU ? ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] : [] } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, grepInvert: /@phone-only/ },
    { name: "pixel7", use: { ...devices["Pixel 7"] }, grepInvert: /@desktop-only/ },
  ],
});
