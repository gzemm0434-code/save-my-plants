import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getSpeciesById } from '@/data/species';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { getCareSummary, getWateringStatus } from '@/utils/careMath';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/services/haptics';

export function CareScreen() {
  const insets = useSafeAreaInsets();
  const plants = useAppStore((s) => s.plants);
  const language = useAppStore((s) => s.language);
  const markWateredToday = useAppStore((s) => s.markWateredToday);
  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId);
  const showToast = useAppStore((s) => s.showToast);

  const t = getDict(language);
  const summary = getCareSummary(plants);

  const sortedPlants = [...plants].sort((a, b) => {
    const sa = getWateringStatus(a);
    const sb = getWateringStatus(b);
    if (sa.wateredToday !== sb.wateredToday) return sa.wateredToday ? 1 : -1;
    return sa.daysUntilNext - sb.daysUntilNext;
  });

  const progressPct =
    summary.doneTasksToday === 0 ? 0 : Math.max(6, Math.round(summary.progressRatio * 100));

  return (
    <ScrollView
      style={{ flex: 1 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.content,
        { paddingBottom: 120 + Math.max(insets.bottom, 12) },
      ]}
    >
      <Text style={styles.title}>{t.care.title}</Text>

      {/* Today's progress summary card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <Text style={styles.summaryLabel}>{t.care.todayTasks}</Text>
          <Text style={styles.summaryCount}>
            {interpolate(t.care.doneCount, {
              done: summary.doneTasksToday,
              total: summary.totalTasksToday,
            })}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      </View>

      {plants.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={{ fontSize: 34 }}>🌿</Text>
          <Text style={styles.emptyTitle}>{t.care.emptyTitle}</Text>
          <Text style={styles.emptyBody}>{t.care.emptyBody}</Text>
        </View>
      ) : (
        <>
          {/* 3-Day Recovery Checkups */}
          {summary.activeCheckups.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>🩺 {t.care.checkupsSection}</Text>
              {summary.activeCheckups.map((plant) => {
                const species = getSpeciesById(plant.speciesId);
                return (
                  <View key={`check_${plant.id}`} style={styles.checkCard}>
                    <View style={styles.thumbBox}>
                      <PlantIllustration
                        archetype={species?.visualArchetype ?? 'monstera'}
                        potColor={plant.potColor}
                        bloomColor={species?.bloomColor}
                        size={46}
                        isYellowing
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {plant.nickname} ({species?.commonName[language]?.split(' ')[0] ?? ''})
                      </Text>
                      <Text style={styles.rowSub}>{t.care.checkupSub}</Text>
                    </View>
                    <Pressable
                      style={styles.checkBtn}
                      onPress={() => {
                        triggerLightHaptic();
                        setSelectedPlantId(plant.id);
                      }}
                    >
                      <Text style={styles.checkBtnText}>{t.care.checkBtn}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          {/* Watering Schedule Checklist */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>💧 {t.care.wateringSection}</Text>
            {sortedPlants.map((plant) => {
              const species = getSpeciesById(plant.speciesId);
              const status = getWateringStatus(plant);
              const spName = plant.customSpeciesName || (species ? species.commonName[language] : '');
              return (
                <Pressable
                  key={plant.id}
                  style={styles.waterCard}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedPlantId(plant.id);
                  }}
                >
                  <Pressable
                    style={[styles.checkbox, status.wateredToday && styles.checkboxDone]}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (!status.wateredToday) {
                        markWateredToday(plant.id);
                        triggerSuccessHaptic();
                        showToast(
                          interpolate(t.shelf.wateredToast, { name: plant.nickname, n: plant.wateringDays }),
                          '💧',
                          'success',
                        );
                      }
                    }}
                  >
                    {status.wateredToday && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
                  </Pressable>

                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.rowTitle,
                        status.wateredToday && styles.doneTitle,
                      ]}
                      numberOfLines={1}
                    >
                      {plant.nickname}{' '}
                      <Text style={styles.speciesTag}>({spName})</Text>
                    </Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      💧 {interpolate(t.common.everyDays, { n: plant.wateringDays })} ·{' '}
                      {t.options.room[plant.roomSpot]}
                    </Text>
                  </View>

                  {status.isOverdue && (
                    <View style={styles.overduePill}>
                      <Text style={styles.overdueText}>
                        {interpolate(t.common.overdueDays, { n: Math.abs(status.daysUntilNext) })}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 16,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 28,
    color: COLORS.text,
  },
  summaryCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  summaryTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
  },
  summaryCount: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.primaryDark,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
    backgroundColor: COLORS.primaryDark,
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: COLORS.textSecondary,
  },
  checkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  thumbBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  checkBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.white,
  },
  waterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 1.8,
    borderColor: '#C5C0B4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  rowTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.text,
  },
  speciesTag: {
    fontFamily: FONTS.sans,
    color: COLORS.textSecondary,
  },
  doneTitle: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  rowSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  overduePill: {
    backgroundColor: COLORS.amberSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  overdueText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: '#A16207',
  },
  emptyCard: {
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 28,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 19,
    color: COLORS.text,
  },
  emptyBody: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
