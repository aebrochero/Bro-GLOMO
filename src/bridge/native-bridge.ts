import { publish } from '@open-cells/core';
import { CH_BRIDGE_LOG, type BridgeLogEntry } from '../config/channels.js';

export interface BiometricResult {
  verified: boolean;
  method: 'faceId' | 'fingerprint' | 'cancelled';
}

export interface ReceiptSharePayload {
  reference: string;
  amountFormatted: string;
  recipient: string;
}

export interface DeviceContext {
  platform: 'ios' | 'android' | 'web';
  runtime: BridgeLogEntry['runtime'];
  biometricsAvailable: boolean;
}

export interface GlomoNativeBridge {
  authenticateBiometric(reason: string): Promise<BiometricResult>;
  triggerHaptic(style: 'success' | 'warning' | 'error'): Promise<void>;
  shareReceipt(payload: ReceiptSharePayload): Promise<{ shared: boolean; channel: string }>;
  getDeviceContext(): Promise<DeviceContext>;
}

type BiometricHandler = (reason: string) => Promise<BiometricResult>;

interface NativeWebViewWindow extends Window {
  webkit?: {
    messageHandlers?: {
      glomoBridge?: {
        postMessage: (msg: unknown) => void;
      };
    };
  };
  GlomoAndroidBridge?: {
    invoke: (method: string, payloadJson: string) => string;
  };
}

let registeredBiometricHandler: BiometricHandler | null = null;
const bridgeLogs: BridgeLogEntry[] = [];

export function registerBiometricSimulator(handler: BiometricHandler): void {
  registeredBiometricHandler = handler;
}

function detectRuntime(): BridgeLogEntry['runtime'] {
  if (typeof window === 'undefined') return 'web-simulator';
  const win = window as NativeWebViewWindow;
  if (win.webkit?.messageHandlers?.glomoBridge) return 'ios-webview';
  if (win.GlomoAndroidBridge) return 'android-webview';
  return 'web-simulator';
}

function recordBridgeLog(
  method: BridgeLogEntry['method'],
  status: BridgeLogEntry['status'],
  summary: string,
): void {
  const entry: BridgeLogEntry = {
    id: `br-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    method,
    runtime: detectRuntime(),
    status,
    summary,
  };
  bridgeLogs.unshift(entry);
  if (bridgeLogs.length > 20) {
    bridgeLogs.pop();
  }
  publish(CH_BRIDGE_LOG, [...bridgeLogs]);
}

export const nativeBridge: GlomoNativeBridge = {
  async authenticateBiometric(reason: string): Promise<BiometricResult> {
    if (!registeredBiometricHandler) {
      recordBridgeLog('authenticateBiometric', 'error', 'No biometric handler registered');
      return { verified: false, method: 'cancelled' };
    }
    const result = await registeredBiometricHandler(reason);
    recordBridgeLog(
      'authenticateBiometric',
      result.verified ? 'ok' : 'rejected',
      result.verified ? `Verified (${result.method})` : 'Rejected / cancelled by user',
    );
    return result;
  },

  async triggerHaptic(style: 'success' | 'warning' | 'error'): Promise<void> {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern = style === 'success' ? [18] : style === 'warning' ? [20, 40, 20] : [50, 30, 50];
      navigator.vibrate(pattern);
    }
    recordBridgeLog('triggerHaptic', 'ok', `Haptic: ${style}`);
  },

  async shareReceipt(payload: ReceiptSharePayload): Promise<{ shared: boolean; channel: string }> {
    const safeText = `Comprobante Bro-GLOMO · Ref ${payload.reference} · ${payload.amountFormatted} · Destino: ${payload.recipient}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'Comprobante Bro-GLOMO', text: safeText });
        recordBridgeLog('shareReceipt', 'ok', `Shared ref ${payload.reference} via Web Share`);
        return { shared: true, channel: 'web-share' };
      } catch {
        recordBridgeLog('shareReceipt', 'rejected', 'Web Share dismissed');
        return { shared: false, channel: 'cancelled' };
      }
    }
    recordBridgeLog('shareReceipt', 'ok', `Simulated share for ref ${payload.reference}`);
    return { shared: true, channel: 'simulator' };
  },

  async getDeviceContext(): Promise<DeviceContext> {
    const runtime = detectRuntime();
    const platform =
      runtime === 'ios-webview' ? 'ios' : runtime === 'android-webview' ? 'android' : 'web';
    const ctx: DeviceContext = { platform, runtime, biometricsAvailable: true };
    recordBridgeLog('getDeviceContext', 'ok', `Runtime: ${runtime}`);
    return ctx;
  },
};
