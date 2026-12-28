import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import type { PlanId } from '@/types/models';
import {
  fetchPaywallPlans,
  getManageSubscriptionsUrl,
  isRevenueCatConfigured,
  purchasePlan,
  restoreSubscriptions,
  SUBSCRIPTION_PLANS,
  type LivePaywallPlan,
} from '@/services/subscription';
import { LEGAL_URLS } from '@/config/legal';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/services/haptics';

const INITIAL_PLANS: Record<PlanId, LivePaywallPlan> = {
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

export function ProScreen() {
  const insets = useSafeAreaInsets();
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const activePlan = useAppStore((s) => s.activePlan);
  const trialActive = useAppStore((s) => s.trialActive);
  const setProStatus = useAppStore((s) => s.setProStatus);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedPlan, setSelectedPlan] = useState<PlanId>('yearly');
  const [livePlans, setLivePlans] = useState<Record<PlanId, LivePaywallPlan>>(INITIAL_PLANS);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [plansLoadFailed, setPlansLoadFailed] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const t = getDict(language);

  const loadPlans = useCallback(async () => {
    if (!isRevenueCatConfigured()) return;
    setLoadingPlans(true);
    setPlansLoadFailed(false);
    try {
      const res = await fetchPaywallPlans();
      setLivePlans(res.plans);
      if (!res.ok) {
        setPlansLoadFailed(true);
      }
    } finally {
      setLoadingPlans(false);
    }
  }, []);

  useEffect(() => {
    if (!isPro) {
      void loadPlans();
    }
  }, [isPro, loadPlans]);

  const openExternalUrl = async (url: string) => {
    triggerLightHaptic();
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        triggerWarningHaptic();
        showToast(t.pro.linkError, '⚠️', 'warning');
        return;
      }
      await Linking.openURL(url);
    } catch {
      triggerWarningHaptic();
      showToast(t.pro.linkError, '⚠️', 'warning');
    }
  };

  const handleSubscribe = async () => {
    if (purchasing || restoring) return;
    triggerLightHaptic();
    setPurchasing(true);
    try {
      const res = await purchasePlan(selectedPlan);
      if (res.ok) {
        setProStatus(true, res.plan ?? selectedPlan, Boolean(res.trialActive));
        triggerSuccessHaptic();
        showToast(t.pro.purchaseSuccess, '👑', 'success');
      } else if (res.cancelled) {
        // User closed App Store / Google Play sheet — no error needed
      } else if (res.pending) {
        showToast(t.pro.paymentPending, '⏳');
      } else if (res.networkError) {
        triggerWarningHaptic();
        showToast(t.pro.networkError, '⚠️', 'warning');
      } else if (res.unavailable) {
        triggerWarningHaptic();
        showToast(t.pro.storeUnavailable, 'ℹ️', 'warning');
      } else {
        triggerWarningHaptic();
        showToast(t.pro.purchaseFailed, '⚠️', 'warning');
      }
    } finally {
      setPurchasing(false);
    }
  };

  const handleRestore = async () => {
    if (restoring || purchasing) return;
    triggerLightHaptic();
    setRestoring(true);
    try {
      const res = await restoreSubscriptions();
      if (res.ok && res.hasPro) {
        setProStatus(true, res.plan ?? null, Boolean(res.trialActive));
        triggerSuccessHaptic();
        showToast(t.pro.restoredOk, '👑', 'success');
      } else if (res.ok && !res.hasPro) {
        showToast(t.pro.restoredNone, 'ℹ️');
      } else if (res.unavailable) {
        showToast(t.pro.storeUnavailable, 'ℹ️', 'warning');
      } else if (res.networkError) {
        triggerWarningHaptic();
        showToast(t.pro.networkError, '⚠️', 'warning');
      } else {
        triggerWarningHaptic();
        showToast(t.pro.restoreFailed, '⚠️', 'warning');
      }
    } finally {
      setRestoring(false);
    }
  };

  const planMeta = (id: PlanId) => {
    const live = livePlans[id];
    const suffix =
      id === 'weekly'
        ? t.pro.perWeekSuffix
        : id === 'monthly'
          ? t.pro.perMonthSuffix
          : t.pro.perYearSuffix;
    const priceLabel = `${live.priceString}${suffix}`;

    if (id === 'weekly') {
      return {
        title: t.pro.weeklyTitle,
        sub: t.pro.weeklySub,
        priceLabel,
        cta: interpolate(t.pro.subscribeCtaTemplate, { price: priceLabel }),
      };
    }

    if (id === 'monthly') {
      return {
        title: t.pro.monthlyTitle,
        sub: t.pro.monthlySub,
        priceLabel,
        cta: interpolate(t.pro.subscribeCtaTemplate, { price: priceLabel }),
      };
    }

    const showTrial = live.trialEligible && live.trialDays > 0;
    const sub = showTrial
      ? live.pricePerMonthString
        ? interpolate(t.pro.yearlySubWithTrial, {
            days: live.trialDays,
            price: live.priceString,
            monthly: live.pricePerMonthString,
          })
        : interpolate(t.pro.yearlySubWithTrialNoMonthly, {
            days: live.trialDays,
            price: live.priceString,
          })
      : live.pricePerMonthString
        ? interpolate(t.pro.yearlyNoTrialSub, { monthly: live.pricePerMonthString })
        : t.pro.yearlyNoTrialSubNoMonthly;

    const cta = showTrial
      ? interpolate(t.pro.yearlyTrialCtaTemplate, {
          days: live.trialDays,
          price: live.priceString,
        })
      : interpolate(t.pro.subscribeCtaTemplate, { price: priceLabel });

    return {
      title: t.pro.yearlyTitle,
      sub,
      priceLabel,
      cta,
      bestBadge: t.pro.bestValue,
      trialBadge: showTrial
        ? interpolate(t.pro.yearlyTrialBadgeDays, { days: live.trialDays })
        : undefined,
    };
  };

  const selectedIsYearlyTrial =
    selectedPlan === 'yearly' &&
    livePlans.yearly.trialEligible &&
    livePlans.yearly.trialDays > 0;

  return (
    <ScrollView
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: 120 + Math.max(insets.bottom, 12) },
      ]}
    >
      {/* Compact Hero Header */}
      <LinearGradient colors={['#2E6042', '#1C412C']} style={styles.heroCard}>
        <Text style={styles.crown}>👑</Text>
        <Text style={styles.heroTitle}>{isPro ? t.pro.activeTitle : t.pro.heroTitle}</Text>
        <Text style={styles.heroSub}>{isPro ? t.pro.activeSub : t.pro.heroSub}</Text>
      </LinearGradient>

      {isPro ? (
        <View style={styles.activeCard}>
          <View style={styles.activeRow}>
            <Text style={styles.activeLabel}>{t.pro.activePlanLabel}</Text>
            <Text style={styles.activeVal}>
              {activePlan ? planMeta(activePlan).title : t.common.pro}
            </Text>
          </View>
          {trialActive && (
            <View style={styles.trialActiveBadge}>
              <Ionicons name="sparkles" size={14} color={COLORS.primary} />
              <Text style={styles.trialActiveText}>{t.pro.trialBadge}</Text>
            </View>
          )}
          <Pressable
            style={styles.manageBtn}
            onPress={() => openExternalUrl(getManageSubscriptionsUrl())}
          >
            <Text style={styles.manageText}>{t.pro.manageBtn}</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {loadingPlans && (
            <View style={styles.loadingPlansRow}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.loadingPlansText}>{t.pro.loadingPlans}</Text>
            </View>
          )}

          {!loadingPlans && plansLoadFailed && isRevenueCatConfigured() && (
            <Pressable style={styles.retryPlansBanner} onPress={() => void loadPlans()}>
              <Ionicons name="refresh" size={14} color={COLORS.terracotta} />
              <Text style={styles.retryPlansText}>{t.pro.plansRetry}</Text>
            </Pressable>
          )}

          {/* Strictly ordered 3 plan cards: Weekly -> Monthly -> Yearly (3-Day Free Trial inside Yearly) */}
          <View style={styles.plans}>
            {SUBSCRIPTION_PLANS.map((plan) => {
              const info = planMeta(plan.id);
              const selected = selectedPlan === plan.id;
              const isYearly = plan.id === 'yearly';

              return (
                <Pressable
                  key={plan.id}
                  style={[
                    styles.planCard,
                    isYearly && styles.planCardYearly,
                    selected && styles.planCardActive,
                  ]}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedPlan(plan.id);
                  }}
                >
                  {isYearly && info.bestBadge && (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestBadgeText}>{info.bestBadge}</Text>
                    </View>
                  )}

                  <View style={styles.planLeft}>
                    <View style={styles.radioRow}>
                      <View style={[styles.radioOuter, selected && styles.radioOuterActive]}>
                        {selected && <View style={styles.radioInner} />}
                      </View>
                      <Text style={[styles.planTitle, isYearly && styles.yearlyTitle]}>
                        {info.title}
                      </Text>
                    </View>

                    {isYearly && info.trialBadge && (
                      <View style={styles.inlineTrialPill}>
                        <Ionicons name="sparkles" size={11} color={COLORS.primaryDark} />
                        <Text style={styles.inlineTrialText}>{info.trialBadge}</Text>
                      </View>
                    )}

                    <Text style={[styles.planSub, isYearly && styles.yearlySub]}>
                      {info.sub}
                    </Text>
                  </View>

                  <Text
                    style={[styles.planPrice, isYearly && styles.yearlyPriceProminent]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                  >
                    {info.priceLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.ctaBtn, (purchasing || restoring) && { opacity: 0.72 }]}
            disabled={purchasing || restoring}
            onPress={() => void handleSubscribe()}
          >
            {purchasing ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.ctaText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.82}>
                {planMeta(selectedPlan).cta}
              </Text>
            )}
          </Pressable>

          <Pressable
            style={[styles.restoreBtn, (restoring || purchasing) && { opacity: 0.65 }]}
            disabled={restoring || purchasing}
            onPress={() => void handleRestore()}
          >
            {restoring ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text style={styles.restoreText}>{t.pro.restoreCta}</Text>
            )}
          </Pressable>

          <Text style={styles.terms}>
            {selectedIsYearlyTrial ? t.pro.termsNote : t.pro.termsNoTrialNote}
          </Text>
        </>
      )}

      {/* Clickable Apple-compliant Legal Links (Privacy Policy & Standard EULA) */}
      <View style={styles.legalRow}>
        <Pressable onPress={() => openExternalUrl(LEGAL_URLS.privacyPolicy)} hitSlop={8}>
          <Text style={styles.legalLink}>{t.pro.privacyPolicy}</Text>
        </Pressable>
        <Text style={styles.legalSep}>•</Text>
        <Pressable onPress={() => openExternalUrl(LEGAL_URLS.termsEula)} hitSlop={8}>
          <Text style={styles.legalLink}>{t.pro.termsEula}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 18,
  },
  heroCard: {
    borderRadius: 24,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    gap: 8,
    ...SHADOWS.card,
  },
  crown: {
    fontSize: 34,
  },
  heroTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 25,
    color: COLORS.white,
    textAlign: 'center',
  },
  heroSub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 19,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    maxWidth: 280,
  },
  loadingPlansRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: -6,
  },
  loadingPlansText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  retryPlansBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.terracottaSoft,
    borderRadius: RADIUS.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E9C4B8',
    marginBottom: -4,
  },
  retryPlansText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    color: COLORS.terracotta,
    textAlign: 'center',
    flexShrink: 1,
  },
  plans: {
    gap: 12,
    marginTop: 4,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    position: 'relative',
    gap: 12,
  },
  planCardYearly: {
    paddingTop: 20,
    paddingBottom: 18,
    backgroundColor: '#FCFDFC',
  },
  planCardActive: {
    borderColor: COLORS.primaryDark,
    borderWidth: 2,
    backgroundColor: '#F5FAF6',
    ...SHADOWS.card,
  },
  bestBadge: {
    position: 'absolute',
    top: -11,
    right: 16,
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3.5,
  },
  bestBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    color: COLORS.white,
    letterSpacing: 0.45,
  },
  planLeft: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#C5C0B4',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioOuterActive: {
    borderColor: COLORS.primaryDark,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },
  planTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
    flexShrink: 1,
  },
  yearlyTitle: {
    fontSize: 16.5,
  },
  inlineTrialPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    marginLeft: 30,
    marginTop: 2,
  },
  inlineTrialText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    letterSpacing: 0.3,
    color: COLORS.primaryDark,
  },
  planSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginLeft: 30,
  },
  yearlySub: {
    fontFamily: FONTS.sansMedium,
    color: COLORS.text,
  },
  planPrice: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
    flexShrink: 0,
  },
  yearlyPriceProminent: {
    fontSize: 20,
    color: COLORS.primaryDark,
  },
  ctaBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 17,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginTop: 2,
    ...SHADOWS.card,
  },
  ctaText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
    textAlign: 'center',
  },
  restoreBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 30,
    paddingVertical: 6,
  },
  restoreText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.primary,
  },
  terms: {
    fontFamily: FONTS.sans,
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 6,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 2,
  },
  legalLink: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    color: COLORS.primaryDark,
    textDecorationLine: 'underline',
  },
  legalSep: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  activeCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activeLabel: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  activeVal: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.primaryDark,
  },
  trialActiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  trialActiveText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  manageBtn: {
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADIUS.pill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  manageText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.primaryDark,
  },
});
