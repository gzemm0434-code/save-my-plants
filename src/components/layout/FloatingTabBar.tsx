import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TabId } from '@/types/models';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { getDict } from '@/i18n';
import { getCareSummary } from '@/utils/careMath';
import { triggerLightHaptic } from '@/services/haptics';

export function FloatingTabBar() {
  const insets = useSafeAreaInsets();
  const activeTab = useAppStore((s) => s.activeTab);
  const language = useAppStore((s) => s.language);
  const plants = useAppStore((s) => s.plants);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setAddSheetOpen = useAppStore((s) => s.setAddSheetOpen);

  const t = getDict(language);
  const care = getCareSummary(plants);

  const renderTab = (tab: TabId, label: string, icon: keyof typeof Ionicons.glyphMap, badge?: boolean) => {
    const active = activeTab === tab;
    return (
      <Pressable
        key={tab}
        style={[styles.tabItem, active && styles.tabItemActive]}
        onPress={() => {
          triggerLightHaptic();
          setActiveTab(tab);
        }}
      >
        <View>
          {tab === 'pro' ? (
            <Text style={{ fontSize: 18 }}>👑</Text>
          ) : (
            <Ionicons
              name={icon}
              size={20}
              color={active ? COLORS.primary : COLORS.textMuted}
            />
          )}
          {badge && <View style={styles.badgeDot} />}
        </View>
        <Text
          style={[styles.tabLabel, active && styles.tabLabelActive]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.78}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.outer, { bottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View style={styles.bar}>
        {renderTab('shelf', t.tabs.shelf, activeTab === 'shelf' ? 'leaf' : 'leaf-outline')}
        {renderTab('care', t.tabs.care, activeTab === 'care' ? 'water' : 'water-outline', care.overdueCount > 0)}

        <View style={styles.fabSpacer} />

        {renderTab('guide', t.tabs.guide, activeTab === 'guide' ? 'book' : 'book-outline')}
        {renderTab('pro', t.tabs.pro, 'ribbon-outline')}
      </View>

      <Pressable
        style={styles.fabOuter}
        onPress={() => {
          triggerLightHaptic();
          setAddSheetOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Add plant or scan sick leaf"
      >
        <View style={styles.fabInner}>
          <Ionicons name="add" size={30} color={COLORS.white} />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 30,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#EDE8DC',
    ...SHADOWS.floating,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 18,
    gap: 2,
  },
  tabItemActive: {
    backgroundColor: COLORS.primarySoft,
  },
  tabLabel: {
    fontFamily: FONTS.sansSemi,
    fontSize: 10.5,
    color: COLORS.textMuted,
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.terracotta,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  fabSpacer: {
    width: 68,
  },
  fabOuter: {
    position: 'absolute',
    top: -18,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(250,248,243,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.floating,
  },
  fabInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
