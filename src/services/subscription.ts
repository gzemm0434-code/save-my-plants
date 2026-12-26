import { Platform } from 'react-native';
import type { PlanId, SubscriptionPlan } from '@/types/models';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  { id: 'weekly', priceLabel: '$4.99/wk', trialDays: 0 },
  { id: 'monthly', priceLabel: '$19.99/mo', trialDays: 0 },
  { id: 'yearly', priceLabel: '$49.99/yr', monthlyEquiv: '$4.17/mo', trialDays: 3 },
];

export const PRO_ENTITLEMENT_ID = 'pro';

export function getManageSubscriptionsUrl(): string {
  return Platform.OS === 'android'
    ? 'https://play.google.com/store/account/subscriptions'
    : 'https://apps.apple.com/account/subscriptions';
}

function getRevenueCatApiKey(): string | undefined {
  if (Platform.OS === 'ios') {
    return process.env.EXPO_PUBLIC_RC_IOS_KEY || process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || undefined;
  }
  if (Platform.OS === 'android') {
    return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || undefined;
  }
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
    // Native Purchases SDK unavailable in Expo Go/simulator without prebuild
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

export interface PurchaseResult {
  ok: boolean;
  cancelled?: boolean;
  unavailable?: boolean;
}

export async function purchasePlan(planId: PlanId): Promise<PurchaseResult> {
  if (!isRevenueCatConfigured()) {
    return { ok: false, unavailable: true };
  }
  try {
    await initializeSubscriptions();
    const Purchases = (await import('react-native-purchases')).default;
    const offerings = await Purchases.getOfferings();
    const current = offerings.current;
    if (!current) {
      return { ok: false, unavailable: true };
    }
    const targetPkg =
      planId === 'yearly'
        ? current.annual
        : planId === 'monthly'
          ? current.monthly
          : current.weekly;
    if (!targetPkg) {
      return { ok: false, unavailable: true };
    }
    const { customerInfo } = await Purchases.purchasePackage(targetPkg);
    return {
      ok: Boolean(customerInfo.entitlements.active[PRO_ENTITLEMENT_ID]),
    };
  } catch (err: unknown) {
    const maybeErr = err as { userCancelled?: boolean } | null;
    if (maybeErr?.userCancelled) {
      return { ok: false, cancelled: true };
    }
    return { ok: false };
  }
}

export async function restoreSubscriptions(): Promise<{ hasPro: boolean; unavailable?: boolean }> {
  if (!isRevenueCatConfigured()) {
    return { hasPro: false, unavailable: true };
  }
  try {
    await initializeSubscriptions();
    const Purchases = (await import('react-native-purchases')).default;
    const info = await Purchases.restorePurchases();
    return {
      hasPro: Boolean(info.entitlements.active[PRO_ENTITLEMENT_ID]),
    };
  } catch {
    return { hasPro: false };
  }
}
