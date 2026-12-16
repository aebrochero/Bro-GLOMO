declare module '@open-cells/page-mixin' {
  import type { LitElement } from 'lit';
  import type { RouteData } from '@open-cells/core';

  export interface PageMixinInterface {
    params: Record<string, string>;
    subscribe(channelName: string, callback: (payload: unknown) => void): void;
    unsubscribe(channels: string | string[]): void;
    publish(channelName: string, value: unknown, options?: { sessionStorage?: boolean }): void;
    navigate(page: string, params?: Record<string, string>): void;
    getCurrentRoute(): RouteData;
    backStep(): void;
    onPageEnter?(): void | Promise<void>;
    onPageLeave?(): void | Promise<void>;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Constructor<T = object> = new (...args: any[]) => T;

  export function PageMixin<T extends Constructor<LitElement>>(
    base: T,
  ): (new (...args: ConstructorParameters<T>) => InstanceType<T> & PageMixinInterface) & {
    [K in keyof T]: T[K];
  };
}

declare module '@open-cells/localize' {
  import type { ReactiveControllerHost } from 'lit';

  export function t(key: string, values?: Record<string, string | number>): string | null;
  export function updateWhenLocaleResourcesChange(host: ReactiveControllerHost): void;
  export function setLang(lang: string): void;
  export function setUrl(url: string): void;
  export function setLocalesHost(host: string): void;
  export function setUseBundles(useBundles: boolean): void;
  export function setWarnOnMissingKeys(warn: boolean): void;
  export function requestResources(): Promise<void>;
  export const intlState: { lang: string };
}
