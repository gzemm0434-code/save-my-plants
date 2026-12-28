import { Platform } from 'react-native';
import type {
  CustomerInfo,
  PurchasesEntitlementInfo,
  PurchasesOffering,
  PurchasesPackage,
} from 'react-native-purchases';
import type { PlanId, SubscriptionPlan } from '@/types/models';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  { id: 'weekly', priceLabel: '$4.99/wk', trialDays: 0 },
  { id: 'monthly', priceLabel: '$19.99/mo', trialDays: 0 },
  { id: 'yearly', priceLabel: '$49.99/yr', monthlyEquiv: '$4.17/mo', trialDays: 3 },
];

export const PRO_ENTITLEMENT_ID = 'save_my_plants_pro';

export interface LivePaywallPlan {
  id: PlanId;
  productId: string;
  packageId: string;
  priceString: string;
  pricePerMonthString: string | null;
  hasFreeTrial: boolean;
  trialDays: number;
  trialEligible: boolean;
  isFromStore: boolean;
}

export interface FetchPlansResult {
  ok: boolean;
  plans: Record<PlanId, LivePaywallPlan>;
  unavailable?: boolean;
  networkError?: boolean;
}

export interface EntitlementState {
  hasPro: boolean;
  plan: PlanId | null;
  trialActive: boolean;
}

export interface CheckProResult extends EntitlementState {
  checked: boolean;
}

export interface PurchaseResult {
  ok: boolean;
  cancelled?: boolean;
  unavailable?: boolean;
  pending?: boolean;
  alreadyPurchased?: boolean;
  networkError?: boolean;
  plan?: PlanId | null;
  trialActive?: boolean;
}

export interface RestoreResult {
  ok: boolean;
  hasPro: boolean;
  unavailable?: boolean;
  networkError?: boolean;
  plan?: PlanId | null;
  trialActive?: boolean;
}

export function getManageSubscriptionsUrl(): string {
  return Platform.OS === 'android'
    ? 'https://play.google.com/store/account/subscriptions'
    : 'https://apps.apple.com/account/subscriptions';
}

function getRevenueCatApiKey(): string | undefined {
  if (Platform.OS === 'ios') {
    return (
      process.env.EXPO_PUBLIC_RC_IOS_KEY?.trim() ||
      process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY?.trim() ||
      undefined
    );
  }
  if (Platform.OS === 'android') {
    return (
      process.env.EXPO_PUBLIC_RC_ANDROID_KEY?.trim() ||
      process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY?.trim() ||
      undefined
    );
  }
  return undefined;
}

export function isRevenueCatConfigured(): boolean {
  return Platform.OS !== 'web' && Boolean(getRevenueCatApiKey());
}

let initPromise: Promise<boolean> | null = null;
let initialized = false;
let cachedPackages: Partial<Record<PlanId, PurchasesPackage>> = {};
let productToPlanMap: Record<string, PlanId> = {};

function getFallbackPlans(): Record<PlanId, LivePaywallPlan> {
  return {
    weekly: {
      id: 'weekly',
      productId: '',
      packageId: '',
      priceString: '$4.99',
      pricePerMonthString: null,
      hasFreeTrial: false,
      trialDays: 0,
      trialEligible: false,
      isFromStore: false,
    },
    monthly: {
      id: 'monthly',
      productId: '',
      packageId: '',
      priceString: '$19.99',
      pricePerMonthString: null,
      hasFreeTrial: false,
      trialDays: 0,
      trialEligible: false,
      isFromStore: false,
    },
    yearly: {
      id: 'yearly',
      productId: '',
      packageId: '',
      priceString: '$49.99',
      pricePerMonthString: '$4.17',
      hasFreeTrial: true,
      trialDays: 3,
      trialEligible: true,
      isFromStore: false,
    },
  };
}

function matchesPeriod(pkg: PurchasesPackage, planId: PlanId): boolean {
  const period = pkg.product?.subscriptionPeriod?.toUpperCase() ?? '';
  if (planId === 'yearly') return period === 'P1Y' || period === 'P12M';
  if (planId === 'monthly') return period === 'P1M';
  return period === 'P1W' || period === 'P7D';
}

function matchesIdentifier(pkg: PurchasesPackage, planId: PlanId): boolean {
  const haystack = `${pkg.identifier} ${pkg.product?.identifier ?? ''}`.toLowerCase();
  if (planId === 'yearly') {
    return haystack.includes('annual') || haystack.includes('year');
  }
  if (planId === 'monthly') {
    return haystack.includes('month');
  }
  return haystack.includes('week');
}

export function resolveOfferingPackages(
  offering: PurchasesOffering | null | undefined,
): Partial<Record<PlanId, PurchasesPackage>> {
  if (!offering) return {};
  const available = Array.isArray(offering.availablePackages) ? offering.availablePackages : [];

  const findForPlan = (
    planId: PlanId,
    direct: PurchasesPackage | null | undefined,
    expectedType: string,
  ): PurchasesPackage | undefined => {
    if (direct) return direct;
    const byType = available.find((pkg) => pkg.packageType === expectedType);
    if (byType) return byType;
    const byPeriod = available.find((pkg) => matchesPeriod(pkg, planId));
    if (byPeriod) return byPeriod;
    return available.find((pkg) => matchesIdentifier(pkg, planId));
  };

  const resolved: Partial<Record<PlanId, PurchasesPackage>> = {};
  const weekly = findForPlan('weekly', offering.weekly, 'WEEKLY');
  const monthly = findForPlan('monthly', offering.monthly, 'MONTHLY');
  const yearly = findForPlan('yearly', offering.annual, 'ANNUAL');
  if (weekly) resolved.weekly = weekly;
  if (monthly) resolved.monthly = monthly;
  if (yearly) resolved.yearly = yearly;

  return resolved;
}

function inferPlanFromProductId(productId: string | undefined): PlanId | null {
  if (!productId) return null;
  if (productToPlanMap[productId]) {
    return productToPlanMap[productId];
  }
  const lower = productId.toLowerCase();
  if (lower.includes('week') || lower.includes('1w') || lower.includes('7d')) return 'weekly';
  if (lower.includes('annual') || lower.includes('year') || lower.includes('1y') || lower.includes('12m')) {
    return 'yearly';
  }
  if (lower.includes('month') || lower.includes('1m')) return 'monthly';
  return null;
}

export function extractEntitlementState(
  info: CustomerInfo | null | undefined,
  preferredPlan?: PlanId | null,
): EntitlementState {
  const active: PurchasesEntitlementInfo | undefined =
    info?.entitlements?.active?.[PRO_ENTITLEMENT_ID];
  if (!active || !active.isActive) {
    return { hasPro: false, plan: null, trialActive: false };
  }
  const plan =
    inferPlanFromProductId(active.productIdentifier) ??
    preferredPlan ??
    null;
  const trialActive = active.periodType?.toUpperCase() === 'TRIAL';
  return { hasPro: true, plan, trialActive };
}

function getIntroFreeTrialDays(pkg: PurchasesPackage): number {
  const intro = pkg.product?.introPrice;
  if (!intro || intro.price !== 0) return 0;
  const units = Number(intro.periodNumberOfUnits) || 0;
  if (units <= 0) return 0;
  const unit = (intro.periodUnit || '').toUpperCase();
  if (unit === 'DAY') return units;
  if (unit === 'WEEK') return units * 7;
  if (unit === 'MONTH') return units * 30;
  if (unit === 'YEAR') return units * 365;
  return 0;
}

function isNetworkPurchaseError(err: unknown, Purchases: { PURCHASES_ERROR_CODE?: Record<string, string> }): boolean {
  const code = (err as { code?: string } | null)?.code;
  const codes = Purchases.PURCHASES_ERROR_CODE;
  if (!code || !codes) return false;
  return code === codes.NETWORK_ERROR || code === codes.OFFLINE_CONNECTION_ERROR;
}

function cacheResolvedPackages(resolved: Partial<Record<PlanId, PurchasesPackage>>): void {
  cachedPackages = resolved;
  const nextMap: Record<string, PlanId> = {};
  (['weekly', 'monthly', 'yearly'] as PlanId[]).forEach((planId) => {
    const prodId = resolved[planId]?.product?.identifier;
    if (prodId) {
      nextMap[prodId] = planId;
    }
  });
  productToPlanMap = nextMap;
}

export function __resetSubscriptionStateForTests(): void {
  initPromise = null;
  initialized = false;
  cachedPackages = {};
  productToPlanMap = {};
}

export async function initializeSubscriptions(): Promise<boolean> {
  const apiKey = getRevenueCatApiKey();
  if (!apiKey || Platform.OS === 'web') return false;
  if (initialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const Purchases = (await import('react-native-purchases')).default;
      if (__DEV__ && Purchases.LOG_LEVEL?.DEBUG !== undefined && typeof Purchases.setLogLevel === 'function') {
        await Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
      }
      Purchases.configure({ apiKey });
      initialized = true;
      return true;
    } catch {
      initPromise = null;
      return false;
    }
  })();

  return initPromise;
}

export async function fetchPaywallPlans(): Promise<FetchPlansResult> {
  const fallback = getFallbackPlans();
  if (!isRevenueCatConfigured()) {
    return { ok: false, unavailable: true, plans: fallback };
  }

  try {
    const ready = await initializeSubscriptions();
    if (!ready) {
      return { ok: false, unavailable: true, plans: fallback };
    }
    const Purchases = (await import('react-native-purchases')).default;
    const offerings = await Purchases.getOfferings();
    const resolved = resolveOfferingPackages(offerings.current);
    cacheResolvedPackages(resolved);

    if (Object.keys(resolved).length === 0) {
      return { ok: false, unavailable: true, plans: fallback };
    }

    const plans: Record<PlanId, LivePaywallPlan> = {
      weekly: fallback.weekly,
      monthly: fallback.monthly,
      yearly: fallback.yearly,
    };

    const productIds = (['weekly', 'monthly', 'yearly'] as PlanId[])
      .map((id) => resolved[id]?.product?.identifier)
      .filter((id): id is string => Boolean(id));

    let eligibilityMap: Record<string, { status?: number }> = {};
    if (
      Platform.OS === 'ios' &&
      productIds.length > 0 &&
      typeof Purchases.checkTrialOrIntroductoryPriceEligibility === 'function'
    ) {
      try {
        eligibilityMap = await Purchases.checkTrialOrIntroductoryPriceEligibility(productIds);
      } catch {
        eligibilityMap = {};
      }
    }

    const eligibleCode = Purchases.INTRO_ELIGIBILITY_STATUS?.INTRO_ELIGIBILITY_STATUS_ELIGIBLE ?? 2;
    const ineligibleCode = Purchases.INTRO_ELIGIBILITY_STATUS?.INTRO_ELIGIBILITY_STATUS_INELIGIBLE ?? 1;
    const noIntroCode =
      Purchases.INTRO_ELIGIBILITY_STATUS?.INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS ?? 3;

    (['weekly', 'monthly', 'yearly'] as PlanId[]).forEach((planId) => {
      const pkg = resolved[planId];
      if (!pkg?.product) return;

      const trialDays = getIntroFreeTrialDays(pkg);
      const hasFreeTrial = trialDays > 0;
      const eligStatus = eligibilityMap[pkg.product.identifier]?.status;

      let trialEligible = hasFreeTrial;
      if (!hasFreeTrial) {
        trialEligible = false;
      } else if (eligStatus === ineligibleCode || eligStatus === noIntroCode) {
        trialEligible = false;
      } else if (eligStatus === eligibleCode) {
        trialEligible = true;
      }

      plans[planId] = {
        id: planId,
        productId: pkg.product.identifier,
        packageId: pkg.identifier,
        priceString: pkg.product.priceString,
        pricePerMonthString: pkg.product.pricePerMonthString ?? null,
        hasFreeTrial,
        trialDays,
        trialEligible,
        isFromStore: true,
      };
    });

    return { ok: true, plans };
  } catch (err: unknown) {
    const Purchases = await import('react-native-purchases').then((m) => m.default).catch(() => ({}));
    return {
      ok: false,
      networkError: isNetworkPurchaseError(err, Purchases),
      plans: fallback,
    };
  }
}

export async function checkProStatus(): Promise<CheckProResult> {
  if (!isRevenueCatConfigured()) {
    return { checked: false, hasPro: false, plan: null, trialActive: false };
  }
  try {
    const ready = await initializeSubscriptions();
    if (!ready) {
      return { checked: false, hasPro: false, plan: null, trialActive: false };
    }
    const Purchases = (await import('react-native-purchases')).default;
    // Populate product-to-plan map silently if not loaded yet so plan names stay accurate
    if (Object.keys(productToPlanMap).length === 0) {
      try {
        const offerings = await Purchases.getOfferings();
        cacheResolvedPackages(resolveOfferingPackages(offerings.current));
      } catch {
        // Ignore offering lookup failure during entitlement check
      }
    }
    const info = await Purchases.getCustomerInfo();
    return { checked: true, ...extractEntitlementState(info) };
  } catch {
    return { checked: false, hasPro: false, plan: null, trialActive: false };
  }
}

export async function subscribeCustomerInfoUpdates(
  onUpdate: (state: EntitlementState) => void,
): Promise<() => void> {
  if (!isRevenueCatConfigured()) return () => {};
  try {
    const ready = await initializeSubscriptions();
    if (!ready) return () => {};
    const Purchases = (await import('react-native-purchases')).default;
    const listener = (info: CustomerInfo) => {
      onUpdate(extractEntitlementState(info));
    };
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      try {
        Purchases.removeCustomerInfoUpdateListener(listener);
      } catch {
        // Ignore teardown failures
      }
    };
  } catch {
    return () => {};
  }
}

export async function purchasePlan(planId: PlanId): Promise<PurchaseResult> {
  if (!isRevenueCatConfigured()) {
    return { ok: false, unavailable: true };
  }
  try {
    const ready = await initializeSubscriptions();
    if (!ready) {
      return { ok: false, unavailable: true };
    }
    const Purchases = (await import('react-native-purchases')).default;
    let targetPkg = cachedPackages[planId];
    if (!targetPkg) {
      const offerings = await Purchases.getOfferings();
      const resolved = resolveOfferingPackages(offerings.current);
      cacheResolvedPackages(resolved);
      targetPkg = resolved[planId];
    }
    if (!targetPkg) {
      return { ok: false, unavailable: true };
    }

    const { customerInfo } = await Purchases.purchasePackage(targetPkg);
    const ent = extractEntitlementState(customerInfo, planId);
    return {
      ok: ent.hasPro,
      plan: ent.plan ?? planId,
      trialActive: ent.trialActive,
    };
  } catch (err: unknown) {
    const Purchases = await import('react-native-purchases').then((m) => m.default).catch(() => null);
    const maybeErr = err as { code?: string; userCancelled?: boolean } | null;
    const codes = Purchases?.PURCHASES_ERROR_CODE;

    if (
      (codes && maybeErr?.code === codes.PURCHASE_CANCELLED_ERROR) ||
      maybeErr?.userCancelled === true
    ) {
      return { ok: false, cancelled: true };
    }
    if (codes && maybeErr?.code === codes.PAYMENT_PENDING_ERROR) {
      return { ok: false, pending: true };
    }
    if (codes && maybeErr?.code === codes.PRODUCT_ALREADY_PURCHASED_ERROR && Purchases) {
      try {
        const info = await Purchases.getCustomerInfo();
        const ent = extractEntitlementState(info, planId);
        if (ent.hasPro) {
          return { ok: true, alreadyPurchased: true, plan: ent.plan ?? planId, trialActive: ent.trialActive };
        }
      } catch {
        // Fall through to generic failure
      }
      return { ok: false, alreadyPurchased: true };
    }
    if (Purchases && isNetworkPurchaseError(err, Purchases)) {
      return { ok: false, networkError: true };
    }
    return { ok: false };
  }
}

export async function restoreSubscriptions(): Promise<RestoreResult> {
  if (!isRevenueCatConfigured()) {
    return { ok: false, hasPro: false, unavailable: true };
  }
  try {
    const ready = await initializeSubscriptions();
    if (!ready) {
      return { ok: false, hasPro: false, unavailable: true };
    }
    const Purchases = (await import('react-native-purchases')).default;
    if (Object.keys(productToPlanMap).length === 0) {
      try {
        const offerings = await Purchases.getOfferings();
        cacheResolvedPackages(resolveOfferingPackages(offerings.current));
      } catch {
        // Proceed with restore even if offerings cannot be fetched
      }
    }
    const info = await Purchases.restorePurchases();
    const ent = extractEntitlementState(info);
    return {
      ok: true,
      hasPro: ent.hasPro,
      plan: ent.plan,
      trialActive: ent.trialActive,
    };
  } catch (err: unknown) {
    const Purchases = await import('react-native-purchases').then((m) => m.default).catch(() => ({}));
    return {
      ok: false,
      hasPro: false,
      networkError: isNetworkPurchaseError(err, Purchases),
    };
  }
}
