import React, { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import { purchasePlan, SUBSCRIPTION_PLANS } from '@/services/subscription';
import { LEGAL_URLS } from '@/config/legal';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/services/haptics';

type PayMethod = 'apple' | 'google' | 'card';

export function CheckoutSheet() {
  const open = useAppStore((s) => s.checkoutOpen);
  const language = useAppStore((s) => s.language);
  const planId = useAppStore((s) => s.selectedPlanForCheckout);
  const trialActive = useAppStore((s) => s.trialActive);
  const closeCheckout = useAppStore((s) => s.closeCheckout);
  const activatePro = useAppStore((s) => s.activatePro);
  const showToast = useAppStore((s) => s.showToast);

  const [method, setMethod] = useState<PayMethod>(Platform.OS === 'android' ? 'google' : 'apple');
  const [processing, setProcessing] = useState(false);

  const t = getDict(language);
  const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
  const canTrial = trialActive && plan.trialDays > 0;

  const handleConfirm = async () => {
    setProcessing(true);
    try {
      const result = await purchasePlan(planId);
      if (result.ok) {
        triggerSuccessHaptic();
        activatePro(planId, canTrial);
        showToast(t.checkout.successToast, '👑', 'success');
      } else {
        triggerWarningHaptic();
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <OverlayContainer visible={open} zIndex={190} animation="slide" onRequestClose={closeCheckout}>
      <Pressable style={styles.backdrop} onPress={closeCheckout}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />
          <Text style={styles.title}>{t.checkout.title}</Text>
          <Text style={styles.subtitle}>{t.checkout.subtitle}</Text>

          <View style={styles.summaryBox}>
            <View style={{ flex: 1 }}>
              <Text style={styles.planTitle}>
                {planId === 'yearly'
                  ? t.pro.yearlyTitle
                  : planId === 'monthly'
                    ? t.pro.monthlyTitle
                    : t.pro.weeklyTitle}
              </Text>
              <Text style={styles.planSub}>
                {canTrial
                  ? interpolate(t.checkout.afterTrial, { price: plan.priceLabel })
                  : plan.priceLabel}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.dueLabel}>{t.checkout.dueToday}</Text>
              <Text style={styles.duePrice}>{canTrial ? '$0.00' : plan.priceLabel.split('/')[0]}</Text>
            </View>
          </View>

          <Text style={styles.methodLabel}>{t.checkout.methodLabel}</Text>
          <View style={styles.methods}>
            {(
              [
                ['apple', t.checkout.applePay, 'logo-apple'],
                ['google', t.checkout.googlePay, 'logo-google'],
                ['card', t.checkout.card, 'card-outline'],
              ] as const
            ).map(([id, label, icon]) => {
              const selected = method === id;
              return (
                <Pressable
                  key={id}
                  style={[styles.methodRow, selected && styles.methodActive]}
                  onPress={() => {
                    triggerLightHaptic();
                    setMethod(id);
                  }}
                >
                  <Ionicons name={icon} size={19} color={selected ? COLORS.primaryDark : COLORS.textSecondary} />
                  <Text style={[styles.methodText, selected && styles.methodTextActive]}>{label}</Text>
                  <View style={[styles.radio, selected && styles.radioActive]}>
                    {selected && <View style={styles.radioDot} />}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            style={[styles.confirmBtn, processing && { opacity: 0.7 }]}
            disabled={processing}
            onPress={handleConfirm}
          >
            {processing ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.confirmText}>
                {canTrial ? t.checkout.confirmTrialBtn : t.checkout.confirmBtn}
              </Text>
            )}
          </Pressable>

          <Pressable style={styles.cancelBtn} onPress={closeCheckout}>
            <Text style={styles.cancelText}>{t.common.cancel}</Text>
          </Pressable>

          <View style={styles.legalRow}>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                Linking.openURL(LEGAL_URLS.privacyPolicy).catch(() =>
                  showToast(t.pro.linkError, '⚠️', 'warning'),
                );
              }}
              hitSlop={6}
            >
              <Text style={styles.legalLink}>{t.pro.privacyPolicy}</Text>
            </Pressable>
            <Text style={styles.legalSep}>•</Text>
            <Pressable
              onPress={() => {
                triggerLightHaptic();
                Linking.openURL(LEGAL_URLS.termsEula).catch(() =>
                  showToast(t.pro.linkError, '⚠️', 'warning'),
                );
              }}
              hitSlop={6}
            >
              <Text style={styles.legalLink}>{t.pro.termsEula}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18,32,23,0.48)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
    gap: 12,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6CFC1',
    alignSelf: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 23,
    color: COLORS.text,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: -6,
  },
  summaryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: '#CBE0D1',
  },
  planTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
  },
  planSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  dueLabel: {
    fontFamily: FONTS.sans,
    fontSize: 11,
    color: COLORS.textMuted,
  },
  duePrice: {
    fontFamily: FONTS.sansBold,
    fontSize: 18,
    color: COLORS.primaryDark,
  },
  methodLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  methods: {
    gap: 8,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  methodActive: {
    borderColor: COLORS.primary,
    backgroundColor: '#F3F8F5',
  },
  methodText: {
    flex: 1,
    fontFamily: FONTS.sansSemi,
    fontSize: 14,
    color: COLORS.text,
  },
  methodTextActive: {
    color: COLORS.primaryDark,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.8,
    borderColor: '#BDB7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: {
    borderColor: COLORS.primary,
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  confirmBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  confirmText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
  },
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  cancelText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },
  legalLink: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11.5,
    color: COLORS.primaryDark,
    textDecorationLine: 'underline',
  },
  legalSep: {
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
});
