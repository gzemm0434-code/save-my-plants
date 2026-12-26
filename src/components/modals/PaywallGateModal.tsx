import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useAppStore } from '@/store/useAppStore';
import { getDict } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerWarningHaptic } from '@/services/haptics';

export function PaywallGateModal() {
  const gate = useAppStore((s) => s.paywallGate);
  const language = useAppStore((s) => s.language);
  const setPaywallGate = useAppStore((s) => s.setPaywallGate);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const closeScanModal = useAppStore((s) => s.closeScanModal);
  const closePlantSetup = useAppStore((s) => s.closePlantSetup);
  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId);

  const t = getDict(language);

  if (!gate) return null;

  const content =
    gate === 'shelf_limit'
      ? { emojis: '🪴 🔒', title: t.gates.shelfTitle, body: t.gates.shelfBody }
      : gate === 'pet_limit'
        ? { emojis: '🐾 🔒', title: t.gates.petTitle, body: t.gates.petBody }
        : gate === 'pet_mode'
          ? { emojis: '🐾 🔒', title: t.gates.petModeTitle, body: t.gates.petModeBody }
          : { emojis: '🩺 🔒', title: t.gates.rescueTitle, body: t.gates.rescueBody };

  const goUpgrade = () => {
    triggerWarningHaptic();
    setPaywallGate(null);
    closeScanModal();
    closePlantSetup();
    setSelectedPlantId(null);
    setActiveTab('pro');
  };

  return (
    <OverlayContainer visible zIndex={200} animation="fade" onRequestClose={() => setPaywallGate(null)}>
      <BlurView intensity={28} tint="dark" style={styles.blur}>
        <Pressable style={styles.backdrop} onPress={() => setPaywallGate(null)}>
          <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.emojis}>{content.emojis}</Text>
            <Text style={styles.title}>{content.title}</Text>
            <Text style={styles.body}>{content.body}</Text>

            <Pressable style={styles.primaryBtn} onPress={goUpgrade}>
              <Text style={styles.primaryText}>{t.common.upgradeToPro} 👑</Text>
            </Pressable>

            <Pressable style={styles.secondaryBtn} onPress={() => setPaywallGate(null)}>
              <Text style={styles.secondaryText}>{t.common.notNow}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </BlurView>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  blur: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18,32,23,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingVertical: 28,
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  emojis: {
    fontSize: 38,
    marginBottom: 12,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: FONTS.sans,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 22,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
  },
  secondaryBtn: {
    marginTop: 14,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  secondaryText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
