export const environment = {
  production: false,
  // No server has this name. Cypress answers every request to it, so a test never reaches the real API.
  apiBaseUrl: 'http://app-api.dhbw-vs.local/v1',
  localStorageKeyPrefix: 'dhbw-vs-app_',
};
