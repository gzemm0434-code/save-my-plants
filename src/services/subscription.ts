import { Platform } from 'react-native';
import type { PlanId, SubscriptionPlan } from '@/types/models';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  { id: 'yearly', priceLabel: '$29.99/yr', monthlyEquiv: '$2.49/mo', trialDays: 3 },
  { id: 'monthly', priceLabel: '$6.99/mo', trialDays: 0 },
  { id: 'weekly', priceLabel: '$2.99/wk', trialDays: 0 },
];

export const PRO_ENTITLEMENT_ID = 'pro';

function getRevenueCatApiKey(): string | undefined {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_RC_IOS_KEY || process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || undefined;
  }
  if (Platform.OS === 'android') return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || undefined;
  return undefined;
}

export function isRevenueCatConfigured(): boolean {
  return Platform.OS !== 'web' && Boolean(getRevenueCatApiKey());
}

let initialized = false;

export async function initializeSubscriptions(): Promise<void> {
  const apiKey = getRevenueCatApiKey();
  if (!apiKey || Platform.OS === 'web' || initialized) return;
  try {
    const Purchases = (await import('react-native-purchases')).default;
    Purchases.configure({ apiKey });
    initialized = true;
  } catch {
    // Safe fallback to local demo flow when native SDK isn't linked (e.g. Expo Go)
  }
}

export async function checkProEntitlement(): Promise<boolean> {
  if (!isRevenueCatConfigured()) return false;
  try {
    await initializeSubscriptions();
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.getCustomerInfo();
    return Boolean(info.entitlements.active[PRO_ENTITLEMENT_ID]);
  } catch {
    return false;
  }
}

export async function purchasePlan(planId: PlanId): Promise<{ ok: boolean; mode: 'live' | 'demo' }> {
  if (!isRevenueCatConfigured()) {
    return { ok: true, mode: 'demo' };
  }
  try {
    await initializeSubscriptions();
    const Purchases = (await import('react-native-purchases')).default;
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) {
      return { ok: false, mode: 'live' };
    }
    const targetPkg =
      planId === 'yearly'
        ? current.annual
        : planId === 'monthly'
          ? current.monthly
          : current.weekly;
    if (!targetPkg) {
      return { ok: false, mode: 'live' };
    }
    const { customerInfo } = await Purchases.purchasePackage(targetPkg);
    return {
      ok: Boolean(customerInfo.entitlements.active[PRO_ENTITLEMENT_ID]),
      mode: 'live',
    };
  } catch {
    return { ok: false, mode: 'live' };
  }
}

export async function restoreSubscriptions(): Promise<{ hasPro: boolean; mode: 'live' | 'demo' }> {
  if (!isRevenueCatConfigured()) {
    return { hasPro: false, mode: 'demo' };
  }
  try {
    await initializeSubscriptions();
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.restorePurchases();
    return {
      hasPro: Boolean(info.entitlements.active[PRO_ENTITLEMENT_ID]),
      mode: 'live',
    };
  } catch {
    return { hasPro: false, mode: 'live' };
  }
}
