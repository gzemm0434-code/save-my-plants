import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { getCareSummary, getWateringStatus, isSameDay } from '@/utils/careMath';
import { resolvePlantProfile } from '@/utils/plantProfile';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { triggerLightHaptic, triggerSuccessHaptic } from '@/services/haptics';
import type { Language, ShelfPlant } from '@/types/models';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const LOCALE_MAP: Record<Language, string> = {
  en: 'en-US',
  tr: 'tr-TR',
  es: 'es-ES',
  de: 'de-DE',
};

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

interface DayEvent {
  plant: ShelfPlant;
  kind: 'watering' | 'watered' | 'checkup' | 'overdue';
}

function buildMonthGrid(year: number, month: number): Array<Date | null> {
  const firstDay = new Date(year, month, 1);
  // Monday-first offset: Sun(0) -> 6, Mon(1) -> 0, ..., Sat(6) -> 5
  const lead = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];
  for (let i = 0; i < lead; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push(new Date(year, month, d));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function getEventsForDay(day: Date, plants: ShelfPlant[], today: Date): DayEvent[] {
  const dayStart = startOfDay(day).getTime();
  const todayStart = startOfDay(today).getTime();
  const dayIso = day.toISOString();
  const events: DayEvent[] = [];

  for (const plant of plants) {
    const loggedWatering = plant.wateringLog.some((entry) => isSameDay(entry.wateredAt, dayIso));
    const lastWaterDate = new Date(plant.lastWateredAt);
    const hasValidLast = !Number.isNaN(lastWaterDate.getTime());
    const lastWaterStart = hasValidLast ? startOfDay(lastWaterDate).getTime() : todayStart;
    const status = getWateringStatus(plant);

    if (loggedWatering) {
      events.push({ plant, kind: 'watered' });
    } else if (dayStart === todayStart && status.isOverdue) {
      events.push({ plant, kind: 'overdue' });
    } else if (dayStart >= todayStart && dayStart >= lastWaterStart && plant.wateringDays > 0) {
      const diffDays = Math.round((dayStart - lastWaterStart) / MS_PER_DAY);
      if (diffDays > 0 && diffDays % plant.wateringDays === 0) {
        events.push({ plant, kind: 'watering' });
      }
    }

    if (
      plant.activeDiagnosis?.followUpDueAt &&
      !plant.activeDiagnosis.followUpDone &&
      isSameDay(plant.activeDiagnosis.followUpDueAt, dayIso)
    ) {
      events.push({ plant, kind: 'checkup' });
    }
  }

  return events;
}

export function CareScreen() {
  const insets = useSafeAreaInsets();
  const plants = useAppStore((s) => s.plants);
  const language = useAppStore((s) => s.language);
  const markWateredToday = useAppStore((s) => s.markWateredToday);
  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId);
  const showToast = useAppStore((s) => s.showToast);

  const t = getDict(language);
  const today = useMemo(() => startOfDay(new Date()), []);
  const [viewMonth, setViewMonth] = useState(() => ({
    year: today.getFullYear(),
    month: today.getMonth(),
  }));
  const [selectedDay, setSelectedDay] = useState<Date>(() => today);

  const summary = getCareSummary(plants);
  const sortedPlants = [...plants].sort((a, b) => {
    const sa = getWateringStatus(a);
    const sb = getWateringStatus(b);
    if (sa.wateredToday !== sb.wateredToday) return sa.wateredToday ? 1 : -1;
    return sa.daysUntilNext - sb.daysUntilNext;
  });

  const progressPct =
    summary.doneTasksToday === 0 ? 0 : Math.max(6, Math.round(summary.progressRatio * 100));

  const locale = LOCALE_MAP[language] ?? 'en-US';
  const monthLabel = useMemo(() => {
    const d = new Date(viewMonth.year, viewMonth.month, 1);
    return d.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  }, [viewMonth.year, viewMonth.month, locale]);

  const weekdayLabels = useMemo(() => {
    // Jan 1, 2024 is a Monday
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(2024, 0, 1 + idx);
      return d.toLocaleDateString(locale, { weekday: 'short' }).slice(0, 2);
    });
  }, [locale]);

  const cells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month],
  );

  const monthEventsMap = useMemo(() => {
    const map: Record<string, DayEvent[]> = {};
    for (const cell of cells) {
      if (!cell) continue;
      map[dateKey(cell)] = getEventsForDay(cell, plants, today);
    }
    return map;
  }, [cells, plants, today]);

  const selectedDayEvents = useMemo(
    () => getEventsForDay(selectedDay, plants, today),
    [selectedDay, plants, today],
  );

  const selectedDayLabel = useMemo(() => {
    if (isSameDay(selectedDay.toISOString(), today.toISOString())) {
      return t.common.today;
    }
    return selectedDay.toLocaleDateString(locale, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }, [selectedDay, today, locale, t.common.today]);

  const isViewingToday =
    isSameDay(selectedDay.toISOString(), today.toISOString()) &&
    viewMonth.year === today.getFullYear() &&
    viewMonth.month === today.getMonth();

  const shiftMonth = (delta: number) => {
    triggerLightHaptic();
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const jumpToToday = () => {
    triggerLightHaptic();
    const now = startOfDay(new Date());
    setViewMonth({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDay(now);
  };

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

      {/* Interactive Botanical Care Calendar */}
      <View style={styles.calendarCard}>
        <View style={styles.calHeader}>
          <View style={styles.calTitleWrap}>
            <Text style={styles.calTitle} numberOfLines={1}>
              {monthLabel}
            </Text>
            {!isViewingToday && (
              <Pressable style={styles.todayBtn} onPress={jumpToToday}>
                <Text style={styles.todayBtnText}>{t.care.todayBtn}</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.calNav}>
            <Pressable style={styles.calNavBtn} onPress={() => shiftMonth(-1)} hitSlop={6}>
              <Ionicons name="chevron-back" size={16} color={COLORS.primaryDark} />
            </Pressable>
            <Pressable style={styles.calNavBtn} onPress={() => shiftMonth(1)} hitSlop={6}>
              <Ionicons name="chevron-forward" size={16} color={COLORS.primaryDark} />
            </Pressable>
          </View>
        </View>

        <View style={styles.weekHeaderRow}>
          {weekdayLabels.map((lbl, idx) => (
            <Text key={`wd-${idx}`} style={styles.weekHeaderText}>
              {lbl}
            </Text>
          ))}
        </View>

        <View style={styles.calGrid}>
          {cells.map((cell, idx) => {
            if (!cell) {
              return <View key={`blank-${idx}`} style={styles.dayCell} />;
            }
            const key = dateKey(cell);
            const events = monthEventsMap[key] ?? [];
            const isSelected = isSameDay(cell.toISOString(), selectedDay.toISOString());
            const isTodayCell = isSameDay(cell.toISOString(), today.toISOString());
            const hasOverdue = events.some((e) => e.kind === 'overdue');
            const hasWatering = events.some((e) => e.kind === 'watering');
            const hasWatered = events.some((e) => e.kind === 'watered');
            const hasCheckup = events.some((e) => e.kind === 'checkup');

            return (
              <Pressable
                key={key}
                style={[
                  styles.dayCell,
                  isTodayCell && !isSelected && styles.dayCellToday,
                  isSelected && styles.dayCellSelected,
                ]}
                onPress={() => {
                  triggerLightHaptic();
                  setSelectedDay(cell);
                }}
              >
                <Text
                  style={[
                    styles.dayNum,
                    isTodayCell && !isSelected && styles.dayNumToday,
                    isSelected && styles.dayNumSelected,
                  ]}
                >
                  {cell.getDate()}
                </Text>
                <View style={styles.dotRow}>
                  {hasOverdue && (
                    <View style={[styles.calDot, { backgroundColor: isSelected ? '#FCD34D' : COLORS.amber }]} />
                  )}
                  {hasWatering && (
                    <View style={[styles.calDot, { backgroundColor: isSelected ? '#93C5FD' : '#3B82F6' }]} />
                  )}
                  {hasWatered && (
                    <View style={[styles.calDot, { backgroundColor: isSelected ? '#A7F3D0' : COLORS.sage }]} />
                  )}
                  {hasCheckup && (
                    <View style={[styles.calDot, { backgroundColor: isSelected ? '#FDBA74' : COLORS.terracotta }]} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.selectedDayPanel}>
          <Text style={styles.selectedDayTitle}>📅 {selectedDayLabel}</Text>
          {selectedDayEvents.length === 0 ? (
            <Text style={styles.selectedDayEmpty}>{t.care.selectedDayEmpty}</Text>
          ) : (
            selectedDayEvents.map((ev, idx) => {
              const profile = resolvePlantProfile(ev.plant);
              const realPhoto = ev.plant.photoUri || ev.plant.activeDiagnosis?.photoUri;
              const badgeColor =
                ev.kind === 'checkup'
                  ? COLORS.terracottaSoft
                  : ev.kind === 'overdue'
                    ? COLORS.amberSoft
                    : ev.kind === 'watered'
                      ? COLORS.primarySoft
                      : '#EBF4FF';
              const badgeTextColor =
                ev.kind === 'checkup'
                  ? COLORS.terracotta
                  : ev.kind === 'overdue'
                    ? '#A16207'
                    : ev.kind === 'watered'
                      ? COLORS.primaryDark
                      : '#1D4ED8';
              const badgeLabel =
                ev.kind === 'checkup'
                  ? t.care.checkupBadge
                  : ev.kind === 'watered'
                    ? isSameDay(selectedDay.toISOString(), today.toISOString())
                      ? t.care.wateredTodayLabel
                      : t.common.done
                    : t.care.scheduledBadge;

              return (
                <Pressable
                  key={`${ev.plant.id}-${ev.kind}-${idx}`}
                  style={styles.calEventRow}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedPlantId(ev.plant.id);
                  }}
                >
                  <View style={styles.calEventThumb}>
                    {realPhoto ? (
                      <Image source={{ uri: realPhoto }} style={styles.thumbImg} resizeMode="cover" />
                    ) : (
                      <PlantIllustration
                        archetype={profile.visualArchetype}
                        potColor={ev.plant.potColor}
                        bloomColor={profile.bloomColor}
                        size={28}
                      />
                    )}
                  </View>
                  <Text style={styles.calEventName} numberOfLines={1}>
                    {ev.plant.nickname}
                  </Text>
                  <View style={[styles.calEventBadge, { backgroundColor: badgeColor }]}>
                    <Text style={[styles.calEventBadgeText, { color: badgeTextColor }]}>
                      {badgeLabel}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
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
                const profile = resolvePlantProfile(plant);
                const species = profile.species;
                const realPhoto = plant.photoUri || plant.activeDiagnosis?.photoUri;
                const displayName =
                  plant.customSpeciesName?.split(' ')[0] ||
                  species?.commonName[language]?.split(' ')[0] ||
                  '';
                return (
                  <View key={`check_${plant.id}`} style={styles.checkCard}>
                    <View style={[styles.thumbBox, realPhoto ? styles.thumbBoxPhoto : null]}>
                      {realPhoto ? (
                        <Image source={{ uri: realPhoto }} style={styles.thumbImg} resizeMode="cover" />
                      ) : (
                        <PlantIllustration
                          archetype={profile.visualArchetype}
                          potColor={plant.potColor}
                          bloomColor={profile.bloomColor}
                          size={44}
                          isYellowing
                        />
                      )}
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {plant.nickname}
                        {displayName ? ` (${displayName})` : ''}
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
              const profile = resolvePlantProfile(plant);
              const species = profile.species;
              const status = getWateringStatus(plant);
              const spName = plant.customSpeciesName || (species ? species.commonName[language] : '');
              const realPhoto = plant.photoUri || plant.activeDiagnosis?.photoUri;
              return (
                <Pressable
                  key={plant.id}
                  style={styles.waterCard}
                  onPress={() => {
                    triggerLightHaptic();
                    setSelectedPlantId(plant.id);
                  }}
                >
                  {/* Checkbox (tik kutusu) */}
                  <Pressable
                    disabled={status.wateredToday}
                    hitSlop={6}
                    style={[
                      styles.checkbox,
                      status.wateredToday && styles.checkboxDone,
                    ]}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (status.wateredToday) return;
                      const didWater = markWateredToday(plant.id);
                      if (!didWater) return;
                      triggerSuccessHaptic();
                      showToast(
                        interpolate(t.shelf.wateredToast, { name: plant.nickname, n: plant.wateringDays }),
                        '💧',
                        'success',
                      );
                    }}
                  >
                    {status.wateredToday && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
                  </Pressable>

                  {/* Real plant photo placed directly to the right of the checkbox */}
                  <View style={[styles.rowPhotoBox, realPhoto ? styles.thumbBoxPhoto : null]}>
                    {realPhoto ? (
                      <Image source={{ uri: realPhoto }} style={styles.thumbImg} resizeMode="cover" />
                    ) : (
                      <PlantIllustration
                        archetype={profile.visualArchetype}
                        potColor={plant.potColor}
                        bloomColor={profile.bloomColor}
                        size={38}
                        isYellowing={status.isOverdue}
                        isDrooping={status.isOverdue}
                      />
                    )}
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text
                      style={[
                        styles.rowTitle,
                        status.wateredToday && styles.doneTitle,
                      ]}
                      numberOfLines={1}
                    >
                      {plant.nickname}{' '}
                      {spName ? <Text style={styles.speciesTag}>({spName})</Text> : null}
                    </Text>
                    <Text style={styles.rowSub} numberOfLines={1}>
                      💧 {interpolate(t.common.everyDays, { n: plant.wateringDays })} ·{' '}
                      {t.options.room[plant.roomSpot]}
                    </Text>
                  </View>

                  {status.wateredToday ? (
                    <View style={styles.donePill}>
                      <Text style={styles.donePillText} numberOfLines={1}>
                        {t.common.done}
                      </Text>
                    </View>
                  ) : status.isOverdue ? (
                    <View style={styles.overduePill}>
                      <Text style={styles.overdueText} numberOfLines={1}>
                        {interpolate(t.common.overdueDays, { n: Math.abs(status.daysUntilNext) })}
                      </Text>
                    </View>
                  ) : null}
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
  calendarCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
    ...SHADOWS.card,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  calTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 0,
  },
  calTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 17,
    color: COLORS.text,
    textTransform: 'capitalize',
    flexShrink: 1,
  },
  todayBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  todayBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: COLORS.primaryDark,
  },
  calNav: {
    flexDirection: 'row',
    gap: 6,
  },
  calNavBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  weekHeaderText: {
    width: '14.28%',
    textAlign: 'center',
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayCellToday: {
    backgroundColor: COLORS.primarySoft,
  },
  dayCellSelected: {
    backgroundColor: COLORS.primaryDark,
  },
  dayNum: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13,
    color: COLORS.text,
  },
  dayNumToday: {
    fontFamily: FONTS.sansBold,
    color: COLORS.primaryDark,
  },
  dayNumSelected: {
    fontFamily: FONTS.sansBold,
    color: COLORS.white,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 2,
    minHeight: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.5,
  },
  selectedDayPanel: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 8,
  },
  selectedDayTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  selectedDayEmpty: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  calEventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  calEventThumb: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  calEventName: {
    flex: 1,
    fontFamily: FONTS.sansSemi,
    fontSize: 13,
    color: COLORS.text,
  },
  calEventBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  calEventBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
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
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowPhotoBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbBoxPhoto: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D9D1C0',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  checkBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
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
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 13,
    paddingVertical: 12,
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
    flexShrink: 0,
  },
  checkboxDone: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
    opacity: 0.85,
  },
  rowTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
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
    flexShrink: 0,
  },
  overdueText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: '#A16207',
  },
  donePill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    flexShrink: 0,
  },
  donePillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10.5,
    color: COLORS.primaryDark,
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
