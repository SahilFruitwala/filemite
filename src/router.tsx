import { createRouter } from '@tanstack/react-router';
import { ErrorPage } from '@/pages/error-page';
import { createLocaleRewrite } from '@/i18n/router';
import { routeTree } from './routeTree.gen';

export function getRouter() {
  const router = createRouter({
    routeTree,
    context: {},
    rewrite: createLocaleRewrite(),
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultErrorComponent: ErrorPage,
  });
  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
