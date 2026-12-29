import { describe, expect, it } from 'vitest';
import { storefrontRoutes } from './app.routes';

describe('unified application routes', () => {
  it('registers the admin route tree in the shared router', () => {
    const adminRoute = storefrontRoutes.find((route) => route.path === 'admin');

    expect(adminRoute).toBeDefined();
    expect(adminRoute?.children?.some((route) => route.path === 'products')).toBe(true);
  });

  it('keeps the storefront pages under the root route', () => {
    const storefrontRoute = storefrontRoutes.find((route) => route.path === '');

    expect(storefrontRoute).toBeDefined();
    expect(storefrontRoute?.children?.some((route) => route.path === 'products')).toBe(true);
    expect(storefrontRoute?.children?.find((route) => route.path === '')?.data?.['systemKey']).toBe('home');
    expect(storefrontRoute?.children?.find((route) => route.path === 'products')?.data?.['systemKey']).toBe('products');
    expect(storefrontRoute?.children?.find((route) => route.path === 'blog')?.data?.['systemKey']).toBe('blog');
  });
});
