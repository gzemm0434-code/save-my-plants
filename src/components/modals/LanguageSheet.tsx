import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';
import { getDict, LANGUAGE_META } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerLightHaptic } from '@/services/haptics';

export function LanguageSheet() {
  const insets = useSafeAreaInsets();
  const open = useAppStore((s) => s.languageSheetOpen);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setLanguageSheetOpen = useAppStore((s) => s.setLanguageSheetOpen);

  const t = getDict(language);

  return (
    <OverlayContainer visible={open} zIndex={180} animation="fade" onRequestClose={() => setLanguageSheetOpen(false)}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setLanguageSheetOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom + 16, 30) }]}>
          <View style={styles.handle} />
          <Text style={styles.title}>{t.header.languageTitle}</Text>
          <View style={styles.list}>
            {LANGUAGE_META.map((item) => {
              const selected = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  style={[styles.row, selected && styles.rowActive]}
                  onPress={() => {
                    triggerLightHaptic();
                    setLanguage(item.code);
                  }}
                >
                  <Text style={styles.flag}>{item.flag}</Text>
                  <Text style={[styles.label, selected && styles.labelActive]}>{item.label}</Text>
                  <Text style={styles.code}>{item.code.toUpperCase()}</Text>
                  {selected && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18,32,23,0.42)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 34,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D5CEC0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
    marginBottom: 14,
  },
  list: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  rowActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  flag: {
    fontSize: 20,
  },
  label: {
    flex: 1,
    fontFamily: FONTS.sansSemi,
    fontSize: 15,
    color: COLORS.text,
  },
  labelActive: {
    color: COLORS.primaryDark,
  },
  code: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.textMuted,
  },
});
