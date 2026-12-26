import React, { useState } from 'react';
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
import { getDict } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import type { PlanId } from '@/types/models';
import {
  getManageSubscriptionsUrl,
  purchasePlan,
  restoreSubscriptions,
  SUBSCRIPTION_PLANS,
} from '@/services/subscription';
import { LEGAL_URLS } from '@/config/legal';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/services/haptics';

export function ProScreen() {
  const insets = useSafeAreaInsets();
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const activePlan = useAppStore((s) => s.activePlan);
  const trialActive = useAppStore((s) => s.trialActive);
  const setProStatus = useAppStore((s) => s.setProStatus);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedPlan, setSelectedPlan] = useState<PlanId>('yearly');
  const [purchasing, setPurchasing] = useState(false);

  const t = getDict(language);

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
    if (purchasing) return;
    triggerLightHaptic();
    setPurchasing(true);
    const canTrial = selectedPlan === 'yearly';
    try {
      const res = await purchasePlan(selectedPlan);
      if (res.ok) {
        setProStatus(true, selectedPlan, canTrial);
        triggerSuccessHaptic();
        showToast(t.pro.purchaseSuccess, '👑', 'success');
      } else if (res.cancelled) {
        // User closed App Store / Google Play sheet — no error needed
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
    triggerLightHaptic();
    const res = await restoreSubscriptions();
    if (res.hasPro) {
      setProStatus(true);
      triggerSuccessHaptic();
      showToast(t.pro.restoredOk, '👑', 'success');
    } else if (res.unavailable) {
      showToast(t.pro.storeUnavailable, 'ℹ️', 'warning');
    } else {
      showToast(t.pro.restoredNone, 'ℹ️');
    }
  };

  const planMeta = (id: PlanId) =>
    id === 'weekly'
      ? { title: t.pro.weeklyTitle, sub: t.pro.weeklySub, cta: t.pro.weeklyCta }
      : id === 'monthly'
        ? { title: t.pro.monthlyTitle, sub: t.pro.monthlySub, cta: t.pro.monthlyCta }
        : {
            title: t.pro.yearlyTitle,
            sub: t.pro.yearlySub,
            cta: t.pro.yearlyCta,
            bestBadge: t.pro.bestValue,
            trialBadge: t.pro.yearlyTrialBadge,
          };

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
              {activePlan ? planMeta(activePlan).title : t.pro.yearlyTitle}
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
                    minimumFontScale={0.82}
                  >
                    {plan.priceLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.ctaBtn, purchasing && { opacity: 0.72 }]}
            disabled={purchasing}
            onPress={handleSubscribe}
          >
            {purchasing ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.ctaText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.82}>
                {planMeta(selectedPlan).cta}
              </Text>
            )}
          </Pressable>

          <Pressable style={styles.restoreBtn} onPress={handleRestore}>
            <Text style={styles.restoreText}>{t.pro.restoreCta}</Text>
          </Pressable>

          <Text style={styles.terms}>{t.pro.termsNote}</Text>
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
