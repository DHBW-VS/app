import { defineConfig } from 'cypress'

export default defineConfig({
  videosFolder: 'cypress/videos',
  screenshotsFolder: 'cypress/screenshots',
  fixturesFolder: 'cypress/fixtures',
  viewportHeight: 823,
  viewportWidth: 411,
  video: false,
  // The tests stub the API. A request without a stub gets a 503 from Cypress and never reaches the real API.
  blockHosts: 'app-api.dhbw-vs.de',
  env: {
    apiBaseUrl: 'https://app-api.dhbw-vs.de/v1',
  },
  e2e: {
    // We've imported your old cypress plugins here.
    // You may want to clean this up later by importing these.
    setupNodeEvents(on, config) {
      return require('./cypress/plugins/index.ts')(on, config)
    },
    baseUrl: 'http://localhost:4200',
  },
})
