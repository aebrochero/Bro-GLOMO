import type { NavigationWithParams, RouteDefinition } from '@open-cells/core';
import { hasValidSession } from '../security/session-vault.js';

export const routes: RouteDefinition[] = [
  {
    path: '/',
    name: 'login',
    component: 'login-page',
    action: async () => {
      await import('../pages/login-page.js');
    },
  },
  {
    path: '/login',
    name: 'login-alias',
    component: 'login-page',
    action: async () => {
      await import('../pages/login-page.js');
    },
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: 'dashboard-page',
    action: async () => {
      await import('../pages/dashboard-page.js');
    },
  },
  {
    path: '/account/:id',
    name: 'account-detail',
    component: 'account-detail-page',
    action: async () => {
      await import('../pages/account-detail-page.js');
    },
  },
  {
    path: '/transfer',
    name: 'transfer',
    component: 'transfer-page',
    action: async () => {
      await import('../pages/transfer-page.js');
    },
  },
];

const PUBLIC_PAGES = new Set(['login', 'login-alias']);

export interface GlomoInterceptorResult {
  intercept: boolean;
  redirect?: {
    page: string;
    params?: Record<string, string>;
  };
}

export const authInterceptor = (navigation: NavigationWithParams): GlomoInterceptorResult => {
  const targetPage = navigation.to?.page ?? 'login';
  if (!PUBLIC_PAGES.has(targetPage) && !hasValidSession()) {
    return {
      intercept: true,
      redirect: { page: 'login', params: {} },
    };
  }
  return { intercept: false };
};
