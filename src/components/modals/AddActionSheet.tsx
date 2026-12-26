import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useAppStore } from '@/store/useAppStore';
import { getDict } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerLightHaptic } from '@/services/haptics';

export function AddActionSheet() {
  const insets = useSafeAreaInsets();
  const open = useAppStore((s) => s.addSheetOpen);
  const language = useAppStore((s) => s.language);
  const setAddSheetOpen = useAppStore((s) => s.setAddSheetOpen);
  const openScanModal = useAppStore((s) => s.openScanModal);
  const openCatalogModal = useAppStore((s) => s.openCatalogModal);

  const t = getDict(language);

  return (
    <OverlayContainer visible={open} zIndex={110} animation="slide" onRequestClose={() => setAddSheetOpen(false)}>
      <BlurView intensity={22} tint="dark" style={styles.blur}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setAddSheetOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 18, 34) }]}>
            <View style={styles.handle} />
            <Text style={styles.title}>{t.addSheet.title}</Text>
            <Text style={styles.subtitle}>{t.addSheet.subtitle}</Text>

            <Pressable
              style={styles.scanCard}
              onPress={() => {
                triggerLightHaptic();
                openScanModal('identify');
              }}
            >
              <View style={styles.scanIconBox}>
                <Text style={{ fontSize: 22 }}>📸</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.scanTitle}>{t.addSheet.scanTitle}</Text>
                <Text style={styles.scanSub}>{t.addSheet.scanSub}</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
            </Pressable>

            <Pressable
              style={styles.catalogCard}
              onPress={() => {
                triggerLightHaptic();
                openCatalogModal();
              }}
            >
              <View style={styles.catalogIconBox}>
                <Text style={{ fontSize: 22 }}>🌿</Text>
              </View>
              <View style={styles.cardBody}>
                <Text style={styles.catalogTitle}>{t.addSheet.catalogTitle}</Text>
                <Text style={styles.catalogSub}>{t.addSheet.catalogSub}</Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>
        </View>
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
    backgroundColor: 'rgba(18,32,23,0.32)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 38,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6CFC1',
    alignSelf: 'center',
    marginBottom: 18,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 24,
    color: COLORS.text,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 18,
  },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 14,
    marginBottom: 12,
  },
  scanIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catalogCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catalogIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  scanTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.white,
  },
  scanSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.78)',
    marginTop: 2,
  },
  catalogTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.text,
  },
  catalogSub: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
