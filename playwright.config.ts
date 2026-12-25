import { defineConfig } from '@playwright/test'

const baseURL=process.env.GAME_URL || 'http://127.0.0.1:5173/'
export default defineConfig({
  testDir:'tests/e2e',
  metadata:{baseURL},
  workers:1,
  timeout:45_000,
  expect:{timeout:6000},
  use:{
    channel:'chrome',baseURL,
    viewport:{width:1280,height:800},
    headless:true,screenshot:'only-on-failure',trace:'retain-on-failure',
  },
  reporter:[['list'],['json',{outputFile:'.work/playwright.json'}]],
  webServer:process.env.GAME_URL?undefined:{command:'npm start',url:baseURL,reuseExistingServer:true},
})
