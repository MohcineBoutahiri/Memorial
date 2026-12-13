import {defineConfig,devices} from '@playwright/test'
export default defineConfig({
 testDir:'./tests',testMatch:'**/*.spec.ts',fullyParallel:false,workers:1,timeout:45000,expect:{timeout:15000},
 reporter:[['list'],['html',{open:'never'}]],
 webServer:process.env.BASE_URL?undefined:{command:'npm run dev -- --host 127.0.0.1 --port 5176 --strictPort',url:'http://127.0.0.1:5176',reuseExistingServer:true},
 use:{baseURL:process.env.BASE_URL||'http://localhost:5176',trace:'retain-on-failure',screenshot:'only-on-failure',launchOptions:{channel:'chrome',args:['--enable-unsafe-swiftshader']},reducedMotion:'reduce'},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['iPhone 13'],defaultBrowserType:'chromium'}}]
})
