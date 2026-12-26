import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';
import { getDict, LANGUAGE_META } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/services/haptics';

type OnboardingStep = 'welcome' | 'first_plant';

interface Props {
  onSkip: () => void;
}

export function WelcomeScreen({ onSkip }: Props) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const openScanModal = useAppStore((s) => s.openScanModal);
  const openCatalogModal = useAppStore((s) => s.openCatalogModal);
  const t = getDict(language);

  const [step, setStep] = useState<OnboardingStep>('welcome');
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const riseAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    fadeAnim.setValue(0);
    riseAnim.setValue(18);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(riseAnim, { toValue: 0, tension: 68, friction: 9, useNativeDriver: true }),
    ]).start();
  }, [step, fadeAnim, riseAnim]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Top Row: Optional Back Button (Step 2) + Language Selector */}
        <View style={styles.topBar}>
          {step === 'first_plant' ? (
            <Pressable
              style={styles.backCircle}
              hitSlop={6}
              onPress={() => {
                triggerLightHaptic();
                setStep('welcome');
              }}
            >
              <Ionicons name="arrow-back" size={18} color={COLORS.text} />
            </Pressable>
          ) : (
            <View style={{ width: 34 }} />
          )}

          <View style={styles.langRow}>
            {LANGUAGE_META.map((item) => {
              const active = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  style={[styles.langPill, active && styles.langPillActive]}
                  onPress={() => {
                    triggerLightHaptic();
                    setLanguage(item.code);
                  }}
                >
                  <Text style={[styles.langText, active && styles.langTextActive]}>
                    {item.flag} {item.code.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ width: 34 }} />
        </View>

        {step === 'welcome' ? (
          <>
            <Animated.View
              style={[
                styles.centerBlock,
                { opacity: fadeAnim, transform: [{ translateY: riseAnim }] },
              ]}
            >
              {/* Brand Logo */}
              <View style={styles.logoMark}>
                <Ionicons name="leaf" size={30} color={COLORS.bg} />
                <View style={styles.logoPlus}>
                  <Ionicons name="add" size={12} color={COLORS.white} />
                </View>
              </View>

              <Text style={styles.brandTitle}>{t.brand}</Text>
              <Text style={styles.valueProp}>{t.welcome.valueProp}</Text>

              {/* Cozy Botanical Wooden Shelf Vignette */}
              <View style={styles.vignetteCard}>
                <View style={styles.vignettePlants}>
                  <PlantIllustration archetype="monstera" potColor="#C86D51" size={84} />
                  <PlantIllustration archetype="orchid" potColor="#F1EDE4" bloomColor="#E88EB5" size={90} />
                  <PlantIllustration archetype="snake" potColor="#7FA88B" size={80} />
                </View>
                <View style={styles.plankWrap}>
                  <LinearGradient colors={['#E1BB8E', '#CF9F6D']} style={styles.plankTop} />
                  <LinearGradient colors={['#BA8556', '#9D6D42']} style={styles.plankFront} />
                </View>
              </View>

              {/* 3 Compact Feature Chips */}
              <View style={styles.chipsRow}>
                <View style={styles.featureChip}>
                  <Text style={styles.chipText}>🩺 {t.welcome.pillDoctor}</Text>
                </View>
                <View style={styles.featureChip}>
                  <Text style={styles.chipText}>🪵 {t.welcome.pillShelf}</Text>
                </View>
                <View style={styles.featureChip}>
                  <Text style={styles.chipText}>🐾 {t.welcome.pillPets}</Text>
                </View>
              </View>
            </Animated.View>

            <View style={styles.footer}>
              <View style={styles.dotsRow}>
                <View style={[styles.dot, styles.dotActive]} />
                <View style={styles.dot} />
              </View>
              <Pressable
                style={styles.ctaBtn}
                onPress={() => {
                  triggerSuccessHaptic();
                  setStep('first_plant');
                }}
              >
                <Text style={styles.ctaText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  {t.welcome.getStarted}
                </Text>
                <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Animated.View
              style={[
                styles.step2Block,
                { opacity: fadeAnim, transform: [{ translateY: riseAnim }] },
              ]}
            >
              <View style={styles.step2ShelfCard}>
                <View style={styles.ghostRow}>
                  <View style={styles.ghostPot}>
                    <Ionicons name="camera-outline" size={20} color="#A69980" />
                  </View>
                  <View style={[styles.ghostPot, styles.ghostPotCenter]}>
                    <Ionicons name="leaf" size={26} color={COLORS.primary} />
                  </View>
                  <View style={styles.ghostPot}>
                    <Ionicons name="flower-outline" size={20} color="#A69980" />
                  </View>
                </View>
                <View style={styles.plankWrap}>
                  <LinearGradient colors={['#E1BB8E', '#CF9F6D']} style={styles.plankTop} />
                  <LinearGradient colors={['#BA8556', '#9D6D42']} style={styles.plankFront} />
                </View>
              </View>

              <Text style={styles.step2Title}>{t.welcome.firstPlantTitle}</Text>
              <Text style={styles.step2Sub}>{t.welcome.firstPlantSub}</Text>

              <View style={styles.optionsList}>
                {/* Option 1: AI Camera Scan */}
                <Pressable
                  style={styles.optionScan}
                  onPress={() => {
                    triggerLightHaptic();
                    openScanModal('identify');
                  }}
                >
                  <View style={styles.optionScanIcon}>
                    <Text style={{ fontSize: 24 }}>📸</Text>
                  </View>
                  <View style={styles.optionBody}>
                    <Text style={styles.optionScanTitle}>{t.welcome.scanCardTitle}</Text>
                    <Text style={styles.optionScanSub}>{t.welcome.scanCardSub}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                </Pressable>

                {/* Option 2: 100-Species Catalog */}
                <Pressable
                  style={styles.optionCatalog}
                  onPress={() => {
                    triggerLightHaptic();
                    openCatalogModal();
                  }}
                >
                  <View style={styles.optionCatalogIcon}>
                    <Text style={{ fontSize: 24 }}>🌿</Text>
                  </View>
                  <View style={styles.optionBody}>
                    <Text style={styles.optionCatalogTitle}>{t.welcome.catalogCardTitle}</Text>
                    <Text style={styles.optionCatalogSub}>{t.welcome.catalogCardSub}</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.primaryDark} />
                </Pressable>
              </View>
            </Animated.View>

            <View style={styles.footer}>
              <View style={styles.dotsRow}>
                <View style={styles.dot} />
                <View style={[styles.dot, styles.dotActive]} />
              </View>
              <Pressable
                style={styles.skipBtn}
                hitSlop={10}
                onPress={() => {
                  triggerLightHaptic();
                  onSkip();
                }}
              >
                <Text style={styles.skipText}>{t.welcome.skipForNow}</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 24,
    justifyContent: 'space-between',
    gap: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  backCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  langRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingVertical: 6,
  },
  langPill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  langText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  langTextActive: {
    color: COLORS.primaryDark,
  },
  centerBlock: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  logoMark: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...SHADOWS.card,
  },
  logoPlus: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.terracotta,
    borderWidth: 2.5,
    borderColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 32,
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  valueProp: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 310,
    marginTop: 8,
    marginBottom: 24,
  },
  vignetteCard: {
    width: '100%',
    backgroundColor: '#F7F2E7',
    borderRadius: 28,
    paddingHorizontal: 12,
    paddingTop: 22,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: '#EBE1CE',
    ...SHADOWS.card,
  },
  vignettePlants: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    zIndex: 2,
  },
  plankWrap: {
    marginTop: -12,
    borderRadius: 6,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  plankTop: {
    height: 11,
  },
  plankFront: {
    height: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
  },
  featureChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#D4E4D8',
  },
  chipText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  step2Block: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  step2ShelfCard: {
    width: '100%',
    backgroundColor: '#F7F2E7',
    borderRadius: 26,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: '#EBE1CE',
    marginBottom: 8,
    ...SHADOWS.card,
  },
  ghostRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingBottom: 14,
    zIndex: 2,
  },
  ghostPot: {
    width: 56,
    height: 56,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBBFA7',
    backgroundColor: 'rgba(255,255,255,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostPotCenter: {
    width: 68,
    height: 70,
    borderColor: COLORS.sage,
    borderStyle: 'solid',
    backgroundColor: 'rgba(231,240,234,0.9)',
  },
  step2Title: {
    fontFamily: FONTS.serifBold,
    fontSize: 28,
    color: COLORS.text,
    textAlign: 'center',
  },
  step2Sub: {
    fontFamily: FONTS.sans,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 8,
  },
  optionsList: {
    width: '100%',
    gap: 12,
  },
  optionScan: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    ...SHADOWS.card,
  },
  optionScanIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionCatalog: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    borderWidth: 1.5,
    borderColor: '#D6E4DA',
    ...SHADOWS.card,
  },
  optionCatalogIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  optionScanTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.white,
  },
  optionScanSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.82)',
  },
  optionCatalogTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
  },
  optionCatalogSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  footer: {
    paddingTop: 8,
    gap: 14,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D7D0C2',
  },
  dotActive: {
    width: 22,
    backgroundColor: COLORS.primaryDark,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 17,
    paddingHorizontal: 20,
    ...SHADOWS.floating,
  },
  ctaText: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    color: COLORS.white,
    flexShrink: 1,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  skipText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 14,
    color: COLORS.textSecondary,
    textDecorationLine: 'underline',
  },
});
