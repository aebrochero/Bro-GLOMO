import { startApp, type InterceptorFunction } from '@open-cells/core';
import { setUrl } from '@open-cells/localize';
import { glomoAuthDm } from './components/dm/glomo-auth-dm.js';
import { authInterceptor, routes } from './router/routes.js';
import './components/ui/glomo-toast-ui.js';
import './components/ui/glomo-biometric-modal-ui.js';
import './components/ui/glomo-inspector-ui.js';

setUrl('/locales/locales.json');

startApp({
  routes,
  mainNode: 'app-content',
  // Open Cells 1.3.0-rc.0 router.js:614 expects { page, params } at runtime; its .d.ts mis-declares string.
  interceptor: authInterceptor as unknown as InterceptorFunction,
});

glomoAuthDm.applyCountryContext('CO');
