import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';
import { getDict, LANGUAGE_META } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/services/haptics';

interface Props {
  onGetStarted: () => void;
}

export function WelcomeScreen({ onGetStarted }: Props) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const t = getDict(language);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const riseAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 520, useNativeDriver: true }),
      Animated.spring(riseAnim, { toValue: 0, tension: 65, friction: 9, useNativeDriver: true }),
    ]).start();
  }, [fadeAnim, riseAnim]);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Subtle Language Selector */}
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
              <PlantIllustration archetype="monstera" potColor="#C86D51" size={88} />
              <PlantIllustration archetype="orchid" potColor="#F1EDE4" bloomColor="#E88EB5" size={94} />
              <PlantIllustration archetype="snake" potColor="#7FA88B" size={84} />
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

        {/* Primary Get Started CTA */}
        <View style={styles.footer}>
          <Pressable
            style={styles.ctaBtn}
            onPress={() => {
              triggerSuccessHaptic();
              onGetStarted();
            }}
          >
            <Text style={styles.ctaText}>{t.welcome.getStarted}</Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
          </Pressable>
        </View>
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
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 8,
  },
  langPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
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
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  langTextActive: {
    color: COLORS.primaryDark,
  },
  centerBlock: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  logoMark: {
    width: 62,
    height: 62,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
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
    fontSize: 34,
    color: COLORS.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  valueProp: {
    fontFamily: FONTS.sans,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
    marginTop: 8,
    marginBottom: 28,
  },
  vignetteCard: {
    width: '100%',
    backgroundColor: '#F7F2E7',
    borderRadius: 28,
    paddingHorizontal: 14,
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
    marginTop: 22,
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
  footer: {
    paddingTop: 14,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 17,
    ...SHADOWS.floating,
  },
  ctaText: {
    fontFamily: FONTS.sansBold,
    fontSize: 16,
    color: COLORS.white,
  },
});
