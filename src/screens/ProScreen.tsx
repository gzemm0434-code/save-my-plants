import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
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
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const activePlan = useAppStore((s) => s.activePlan);
  const trialActive = useAppStore((s) => s.trialActive);
  const setProStatus = useAppStore((s) => s.setProStatus);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedPlan, setSelectedPlan] = useState<PlanId>('yearly');
  const [freeTrialOn, setFreeTrialOn] = useState(true);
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
    const canTrial = freeTrialOn && selectedPlan === 'yearly';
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

  const rows = [
    [t.pro.featShelf, t.pro.featShelfFree, t.pro.featShelfPro],
    [t.pro.featPet, t.pro.featPetFree, t.pro.featPetPro],
    [t.pro.featPetMode, t.pro.featPetModeFree, t.pro.featPetModePro],
    [t.pro.featRescue, t.pro.featRescueFree, t.pro.featRescuePro],
  ];

  const planMeta = (id: PlanId) =>
    id === 'yearly'
      ? { title: t.pro.yearlyTitle, sub: t.pro.yearlySub, badge: t.pro.bestValue }
      : id === 'monthly'
        ? { title: t.pro.monthlyTitle, sub: t.pro.monthlySub }
        : { title: t.pro.weeklyTitle, sub: t.pro.weeklySub };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {/* Hero Banner */}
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
            <View style={styles.trialBadge}>
              <Ionicons name="sparkles" size={14} color={COLORS.primary} />
              <Text style={styles.trialBadgeText}>{t.pro.trialBadge}</Text>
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
          {/* Feature Comparison Table */}
          <View style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={[styles.colHead, { flex: 1.5 }]}>{t.pro.colFeature}</Text>
              <Text style={[styles.colHead, { flex: 0.75, textAlign: 'center' }]}>{t.pro.colFree}</Text>
              <Text style={[styles.colHead, { flex: 0.9, textAlign: 'right', color: COLORS.text }]}>
                {t.pro.colPro} 👑
              </Text>
            </View>
            {rows.map(([feat, freeVal, proVal], idx) => (
              <View
                key={feat}
                style={[styles.tableRow, idx === rows.length - 1 && { borderBottomWidth: 0 }]}
              >
                <Text style={[styles.cellFeat, { flex: 1.5 }]}>{feat}</Text>
                <Text style={[styles.cellFree, { flex: 0.75, textAlign: 'center' }]}>{freeVal}</Text>
                <Text style={[styles.cellPro, { flex: 0.9, textAlign: 'right' }]}>{proVal}</Text>
              </View>
            ))}
          </View>

          {/* 3-Day Free Trial Toggle (Yearly Plan) */}
          <View style={styles.trialRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.trialTitle}>{t.pro.trialTitle}</Text>
              <Text style={styles.trialSub}>{t.pro.trialSub}</Text>
            </View>
            <Switch
              value={freeTrialOn}
              onValueChange={(v) => {
                triggerLightHaptic();
                setFreeTrialOn(v);
              }}
              trackColor={{ false: '#D4CFC2', true: COLORS.primaryDark }}
              thumbColor={COLORS.white}
            />
          </View>

          {/* 3 Subscription Plans (Paid directly via App Store / Google Play) */}
          <View style={styles.plans}>
            {SUBSCRIPTION_PLANS.map((plan) => {
              const info = planMeta(plan.id);
              const selected = selectedPlan === plan.id;
              const isYearly = plan.id === 'yearly';
              return (
                <Pressable
                  key={plan.id}
                  style={[styles.planCard, selected && styles.planCardActive]}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedPlan(plan.id);
                  }}
                >
                  {info.badge && (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestBadgeText}>{info.badge}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.planTitle}>{info.title}</Text>
                    <Text style={styles.planSub}>{info.sub}</Text>
                  </View>
                  <Text style={[styles.planPrice, isYearly && styles.yearlyPriceProminent]}>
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
              <Text style={styles.ctaText}>
                {freeTrialOn && selectedPlan === 'yearly'
                  ? t.pro.startTrialCta
                  : t.pro.continueCta}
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
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 120,
    gap: 14,
  },
  heroCard: {
    borderRadius: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 6,
    ...SHADOWS.card,
  },
  crown: {
    fontSize: 32,
  },
  heroTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 24,
    color: COLORS.white,
    textAlign: 'center',
  },
  heroSub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
  },
  tableCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE2',
  },
  colHead: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F4F0E7',
  },
  cellFeat: {
    fontFamily: FONTS.sansMedium,
    fontSize: 13,
    color: COLORS.text,
  },
  cellFree: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  cellPro: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  trialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  trialTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.text,
  },
  trialSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  plans: {
    gap: 10,
  },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    position: 'relative',
  },
  planCardActive: {
    borderColor: COLORS.primaryDark,
    borderWidth: 2,
    backgroundColor: '#FBFDFB',
  },
  bestBadge: {
    position: 'absolute',
    top: -10,
    right: 14,
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  bestBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 9.5,
    color: COLORS.white,
    letterSpacing: 0.4,
  },
  planTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
  },
  planSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  planPrice: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
  },
  yearlyPriceProminent: {
    fontSize: 19,
    color: COLORS.primaryDark,
  },
  ctaBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 2,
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
    paddingHorizontal: 8,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingVertical: 4,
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
  trialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  trialBadgeText: {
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
