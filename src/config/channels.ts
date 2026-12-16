import { $bridge, publish } from '@open-cells/core';
import type { CountryCode, CountryConfig } from './countries.js';

export const CH_SESSION = 'ch_session';
export const CH_COUNTRY_CONFIG = 'ch_country_config';
export const CH_ACCOUNTS = 'ch_accounts';
export const CH_TOAST = 'ch_toast';
export const CH_BRIDGE_LOG = 'ch_bridge_log';
export const CH_ASO_LOG = 'ch_aso_log';

export interface SessionState {
  authenticated: boolean;
  userId: string;
  holderName: string;
  country: CountryCode;
  expiresAt: number;
}

export interface AccountModel {
  id: string;
  alias: string;
  type: 'checking' | 'savings';
  maskedNumber: string;
  balance: number;
  currency: CountryConfig['currency'];
  country: CountryCode;
}

export interface TransactionModel {
  id: string;
  accountId: string;
  concept: string;
  category: string;
  amount: number;
  direction: 'credit' | 'debit';
  dateIso: string;
}

export interface ToastMessage {
  id: string;
  kind: 'info' | 'success' | 'warning' | 'error';
  text: string;
}

export interface BridgeLogEntry {
  id: string;
  timestamp: string;
  method: 'authenticateBiometric' | 'triggerHaptic' | 'shareReceipt' | 'getDeviceContext';
  runtime: 'web-simulator' | 'ios-webview' | 'android-webview';
  status: 'ok' | 'rejected' | 'error';
  summary: string;
}

export interface AsoLogEntry {
  id: string;
  timestamp: string;
  method: 'GET' | 'POST';
  endpoint: string;
  status: number;
  country: CountryCode;
  tsecMasked: string;
  idempotencyKey?: string;
}

export function unwrapChannelValue<T>(payload: unknown): T {
  if (
    payload !== null &&
    typeof payload === 'object' &&
    'value' in payload &&
    ('time' in payload || 'uuid' in payload || Object.keys(payload).length === 1)
  ) {
    return (payload as { value: T }).value;
  }
  return payload as T;
}

export function safePublish<T>(channelName: string, value: T): void {
  if ($bridge) {
    publish(channelName, value);
  }
}

export function notifyToast(kind: ToastMessage['kind'], text: string): void {
  safePublish<ToastMessage>(CH_TOAST, {
    id: `toast-${Date.now().toString(36)}`,
    kind,
    text,
  });
}
