import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { getDict } from '@/i18n';
import { triggerLightHaptic } from '@/services/haptics';

export function AppHeader() {
  const language = useAppStore((s) => s.language);
  const petModeEnabled = useAppStore((s) => s.petModeEnabled);
  const isPro = useAppStore((s) => s.isPro);
  const petChecksUsed = useAppStore((s) => s.petChecksUsed);
  const setLanguageSheetOpen = useAppStore((s) => s.setLanguageSheetOpen);
  const togglePetMode = useAppStore((s) => s.togglePetMode);
  const setActiveTab = useAppStore((s) => s.setActiveTab);

  const t = getDict(language);

  const petLabel = petModeEnabled
    ? t.header.petModeOn
    : isPro
      ? t.header.petModeShort
      : petChecksUsed === 0
        ? t.header.petModeOneFree
        : t.header.petModeShort;

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.brandRow}
        hitSlop={6}
        onPress={() => {
          triggerLightHaptic();
          setActiveTab('shelf');
        }}
      >
        <View style={styles.logoBox}>
          <Ionicons name="leaf" size={16} color={COLORS.bg} />
          <View style={styles.logoPlus}>
            <Ionicons name="add" size={8} color={COLORS.white} />
          </View>
        </View>
        <Text style={styles.brandText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.78}>
          {t.brand}
        </Text>
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          style={styles.pill}
          hitSlop={4}
          onPress={() => {
            triggerLightHaptic();
            setLanguageSheetOpen(true);
          }}
        >
          <Ionicons name="globe-outline" size={13} color="#3F78A8" />
          <Text style={styles.pillText} numberOfLines={1}>
            {language.toUpperCase()}
          </Text>
          <Ionicons name="chevron-down" size={11} color={COLORS.textSecondary} />
        </Pressable>

        <Pressable
          style={[
            styles.pill,
            styles.petPill,
            petModeEnabled && styles.petPillActive,
            !isPro && petChecksUsed > 0 && styles.petPillLocked,
          ]}
          hitSlop={4}
          onPress={() => {
            triggerLightHaptic();
            togglePetMode();
          }}
        >
          <Text style={styles.paw}>🐾</Text>
          <Text
            style={[styles.pillText, petModeEnabled && styles.petTextActive]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            {petLabel}
          </Text>
          {!isPro && petChecksUsed > 0 && (
            <Ionicons name="lock-closed" size={11} color={COLORS.amber} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexShrink: 1,
    minWidth: 0,
  },
  logoBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoPlus: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: COLORS.terracotta,
    borderWidth: 1.5,
    borderColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexShrink: 0,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: '#D6E4DA',
  },
  petPill: {
    flexShrink: 1,
  },
  petPillActive: {
    backgroundColor: COLORS.terracotta,
    borderColor: COLORS.terracotta,
  },
  petPillLocked: {
    backgroundColor: '#F3EFE4',
    borderColor: '#E5DCC6',
  },
  paw: {
    fontSize: 11,
  },
  pillText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11.5,
    color: COLORS.text,
  },
  petTextActive: {
    color: COLORS.white,
  },
});
