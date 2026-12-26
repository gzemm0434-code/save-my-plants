import React from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, POT_COLORS, RADIUS } from '@/theme';
import type { PotColorHex } from '@/types/models';
import { formatShortDate, getWateringStatus } from '@/utils/careMath';
import { resolvePlantProfile } from '@/utils/plantProfile';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/services/haptics';
import { cancelScheduledNotification } from '@/services/notifications';

export function PlantDetailSheet() {
  const insets = useSafeAreaInsets();
  const selectedPlantId = useAppStore((s) => s.selectedPlantId);
  const plants = useAppStore((s) => s.plants);
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const revealedPetSpeciesIds = useAppStore((s) => s.revealedPetSpeciesIds);
  const petChecksUsed = useAppStore((s) => s.petChecksUsed);
  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId);
  const markWateredToday = useAppStore((s) => s.markWateredToday);
  const updatePlantPotColor = useAppStore((s) => s.updatePlantPotColor);
  const toggleRescueStep = useAppStore((s) => s.toggleRescueStep);
  const completeFollowUpCheck = useAppStore((s) => s.completeFollowUpCheck);
  const revealPetSafety = useAppStore((s) => s.revealPetSafety);
  const removePlant = useAppStore((s) => s.removePlant);
  const showToast = useAppStore((s) => s.showToast);
  const setPaywallGate = useAppStore((s) => s.setPaywallGate);

  const t = getDict(language);
  const plant = plants.find((p) => p.id === selectedPlantId);
  if (!plant) return null;

  const profile = resolvePlantProfile(plant);
  const species = profile.species;
  const status = getWateringStatus(plant);
  const petUnlocked = isPro || revealedPetSpeciesIds.includes(profile.petCheckKey);
  const petSafe = profile.petSafeCats && profile.petSafeDogs;
  const speciesTitle = plant.customSpeciesName || (species ? species.commonName[language] : plant.nickname);
  const realPhoto = plant.photoUri || plant.activeDiagnosis?.photoUri;

  const handleWaterToday = () => {
    if (status.wateredToday) return;
    const didWater = markWateredToday(plant.id);
    if (!didWater) return;
    triggerSuccessHaptic();
    showToast(
      interpolate(t.shelf.wateredToast, { name: plant.nickname, n: plant.wateringDays }),
      '💧',
      'success',
    );
  };

  const handleRemove = () => {
    const doRemove = () => {
      cancelScheduledNotification(plant.activeDiagnosis?.notificationId);
      removePlant(plant.id);
      showToast(interpolate(t.shelf.removedToast, { name: plant.nickname }), '🗑️');
    };
    if (Platform.OS === 'web') {
      doRemove();
      return;
    }
    Alert.alert(
      t.common.removeConfirmTitle,
      interpolate(t.common.removeConfirmBody, { name: plant.nickname }),
      [
        { text: t.common.cancel, style: 'cancel' },
        { text: t.common.delete, style: 'destructive', onPress: doRemove },
      ],
    );
  };

  const handleRevealPet = () => {
    triggerLightHaptic();
    const ok = revealPetSafety(profile.petCheckKey);
    if (!ok) triggerWarningHaptic();
  };

  return (
    <OverlayContainer visible zIndex={120} animation="slide" onRequestClose={() => setSelectedPlantId(null)}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedPlantId(null)} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />

          <View style={styles.topRow}>
            <View style={[styles.heroArt, realPhoto ? { overflow: 'hidden' } : null]}>
              {realPhoto ? (
                <Image source={{ uri: realPhoto }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
              ) : (
                <PlantIllustration
                  archetype={profile.visualArchetype}
                  potColor={plant.potColor}
                  bloomColor={profile.bloomColor}
                  size={84}
                  isYellowing={status.isOverdue}
                  isDrooping={status.isOverdue}
                />
              )}
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.nickname}>{plant.nickname}</Text>
              <Text style={styles.speciesName}>{speciesTitle}</Text>
              {Boolean(profile.botanicalName) && (
                <Text style={styles.latinName}>{profile.botanicalName}</Text>
              )}
              <View style={styles.spotPill}>
                <Ionicons name="location-outline" size={12} color={COLORS.primary} />
                <Text style={styles.spotText} numberOfLines={1}>
                  {t.options.room[plant.roomSpot]}
                </Text>
              </View>
            </View>
            <Pressable style={styles.closeBtn} onPress={() => setSelectedPlantId(null)}>
              <Ionicons name="close" size={20} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Watering Status + Primary CTA */}
            <View style={styles.waterRow}>
              <View style={styles.waterStat}>
                <Text style={styles.statLabel}>{t.detail.lastWatered}</Text>
                <Text style={styles.statVal}>
                  {status.wateredToday ? t.common.today : formatShortDate(plant.lastWateredAt, language)}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.waterStat}>
                <Text style={styles.statLabel}>{t.detail.nextWater}</Text>
                <Text
                  style={[
                    styles.statVal,
                    status.isOverdue && { color: COLORS.danger },
                    status.isDueToday && { color: COLORS.amber },
                  ]}
                >
                  {status.wateredToday
                    ? interpolate(t.common.inDays, { n: plant.wateringDays })
                    : status.isOverdue
                      ? interpolate(t.common.overdueDays, { n: Math.abs(status.daysUntilNext) })
                      : status.isDueToday
                        ? t.common.today
                        : interpolate(t.common.inDays, { n: status.daysUntilNext })}
                </Text>
              </View>
            </View>

            <Pressable
              disabled={status.wateredToday}
              style={[styles.waterBtn, status.wateredToday && styles.waterBtnDone]}
              onPress={handleWaterToday}
            >
              <Ionicons
                name={status.wateredToday ? 'checkmark-circle' : 'water'}
                size={18}
                color={COLORS.white}
              />
              <Text style={styles.waterBtnText}>
                {status.wateredToday ? t.detail.alreadyWateredCta : t.detail.waterTodayCta}
              </Text>
            </Pressable>
            {status.wateredToday && (
              <Text style={styles.oncePerDayHint}>{t.detail.wateredOnceHint}</Text>
            )}

            {/* Live Pot Color Picker for Shelf Plants */}
            <View style={styles.potPickerCard}>
              <Text style={styles.potPickerLabel}>🏺 {t.detail.potColorLabel}</Text>
              <View style={styles.potRow}>
                {POT_COLORS.map((p) => {
                  const selected = plant.potColor === p.hex;
                  return (
                    <Pressable
                      key={p.hex}
                      style={[styles.potSwatchOuter, selected && styles.potSwatchSelected]}
                      onPress={() => {
                        triggerLightHaptic();
                        updatePlantPotColor(plant.id, p.hex as PotColorHex);
                        showToast(t.detail.potColorUpdated, '🏺', 'success');
                      }}
                    >
                      <View style={[styles.potSwatchInner, { backgroundColor: p.hex }]} />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Ideal Care Summary */}
            <Text style={styles.sectionTitle}>{t.detail.idealCare}</Text>
            <View style={styles.careGrid}>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  💧 {t.detail.waterFreq}
                </Text>
                <Text style={styles.cellValue}>{interpolate(t.common.everyDays, { n: plant.wateringDays })}</Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  ☀️ {t.detail.light}
                </Text>
                <Text style={styles.cellValue}>{t.options.light[profile.idealLight]}</Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  🪴 {t.detail.soil}
                </Text>
                <Text style={styles.cellValue}>{t.options.soil[profile.idealSoil]}</Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  💨 {t.detail.humidity}
                </Text>
                <Text style={styles.cellValue}>{t.options.humidity[profile.humidity]}</Text>
              </View>
            </View>

            {Boolean(profile.careTip?.[language]) && (
              <View style={styles.tipCard}>
                <Text style={styles.tipTitle}>🌱 {t.detail.careTip}</Text>
                <Text style={styles.tipBody}>{profile.careTip?.[language]}</Text>
              </View>
            )}

            {/* Pet Safety Card */}
            <View
              style={[
                styles.petCard,
                petUnlocked && (petSafe ? styles.petCardSafe : styles.petCardToxic),
              ]}
            >
              <View style={styles.petHeader}>
                <Text style={styles.petTitle}>🐾 {t.detail.petSafetyTitle}</Text>
                {petUnlocked && (
                  <View style={[styles.petStatusBadge, { backgroundColor: petSafe ? '#2D5A3F' : COLORS.danger }]}>
                    <Text style={styles.petStatusText}>
                      {petSafe ? t.shelf.safeBadge : t.shelf.toxicBadge}
                    </Text>
                  </View>
                )}
              </View>

              {petUnlocked ? (
                <>
                  <View style={styles.petRow}>
                    <View style={styles.petMini}>
                      <Text style={styles.petMiniText}>
                        🐱 {t.detail.cats}:{' '}
                        <Text style={{ fontFamily: FONTS.sansBold, color: profile.petSafeCats ? COLORS.primary : COLORS.danger }}>
                          {profile.petSafeCats ? t.detail.safe : t.detail.toxic}
                        </Text>
                      </Text>
                    </View>
                    <View style={styles.petMini}>
                      <Text style={styles.petMiniText}>
                        🐶 {t.detail.dogs}:{' '}
                        <Text style={{ fontFamily: FONTS.sansBold, color: profile.petSafeDogs ? COLORS.primary : COLORS.danger }}>
                          {profile.petSafeDogs ? t.detail.safe : t.detail.toxic}
                        </Text>
                      </Text>
                    </View>
                  </View>
                  {Boolean(profile.toxicityNote?.[language]) && (
                    <Text style={styles.petNote}>{profile.toxicityNote?.[language]}</Text>
                  )}
                </>
              ) : (
                <View style={styles.petLocked}>
                  <Text style={styles.petLockedText}>
                    {petChecksUsed === 0 ? t.detail.petSafetyTitle : t.detail.lockedPetDesc}
                  </Text>
                  <Pressable style={styles.unlockBtn} onPress={handleRevealPet}>
                    <Ionicons name={petChecksUsed === 0 ? 'eye-outline' : 'lock-closed'} size={14} color={COLORS.white} />
                    <Text style={styles.unlockBtnText}>
                      {petChecksUsed === 0 ? t.detail.revealFreeCta : t.detail.unlockProCta}
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            {/* Active 3-Step Rescue Checklist */}
            {plant.activeDiagnosis && (
              <View style={styles.rescueCard}>
                <Text style={styles.rescueTitle}>🩺 {t.detail.rescuePlanTitle}</Text>
                <Text style={styles.rescueIssue}>{plant.activeDiagnosis.issueTitle[language]}</Text>

                {plant.activeDiagnosis.rescueSteps.map((step, index) => {
                  const locked = !isPro && index > 0;
                  return (
                    <Pressable
                      key={step.id}
                      style={[styles.stepRow, locked && styles.stepLocked]}
                      onPress={() => {
                        if (locked) {
                          setPaywallGate('rescue_guide');
                          return;
                        }
                        triggerLightHaptic();
                        toggleRescueStep(plant.id, step.id);
                      }}
                    >
                      <View style={[styles.checkbox, step.completed && styles.checkboxDone]}>
                        {locked ? (
                          <Ionicons name="lock-closed" size={11} color={COLORS.amber} />
                        ) : step.completed ? (
                          <Ionicons name="checkmark" size={13} color={COLORS.white} />
                        ) : null}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.stepTitle,
                            step.completed && styles.stepDoneText,
                          ]}
                        >
                          {index + 1}. {locked ? t.detail.proRescueBlur : step.title[language]}
                        </Text>
                        {!locked && <Text style={styles.stepDetail}>{step.detail[language]}</Text>}
                      </View>
                    </Pressable>
                  );
                })}

                {plant.activeDiagnosis.followUpDueAt && !plant.activeDiagnosis.followUpDone && (
                  <Pressable
                    style={styles.followUpBtn}
                    onPress={() => {
                      triggerSuccessHaptic();
                      completeFollowUpCheck(plant.id);
                      showToast(t.detail.followUpTitle + ' ✓', '🌿', 'success');
                    }}
                  >
                    <Ionicons name="calendar-outline" size={15} color={COLORS.primary} />
                    <Text style={styles.followUpText}>
                      {t.detail.completeCheckBtn} ({formatShortDate(plant.activeDiagnosis.followUpDueAt, language)})
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            <Pressable style={styles.removeBtn} onPress={handleRemove}>
              <Ionicons name="trash-outline" size={15} color={COLORS.danger} />
              <Text style={styles.removeText}>{t.detail.removeBtn}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18,32,23,0.44)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '88%',
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D6CFC1',
    alignSelf: 'center',
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  heroArt: {
    width: 88,
    height: 88,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroInfo: {
    flex: 1,
  },
  nickname: {
    fontFamily: FONTS.serifBold,
    fontSize: 24,
    color: COLORS.text,
  },
  speciesName: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  latinName: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    fontStyle: 'italic',
    color: COLORS.textMuted,
    marginTop: 1,
  },
  spotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: COLORS.cardCream,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginTop: 6,
  },
  spotText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11,
    color: COLORS.primary,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  scrollBody: {
    paddingBottom: 24,
    gap: 12,
  },
  waterRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
  },
  waterStat: {
    flex: 1,
    alignItems: 'center',
  },
  divider: {
    width: 1,
    backgroundColor: COLORS.border,
  },
  statLabel: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  statVal: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
    marginTop: 2,
  },
  waterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
  },
  waterBtnDone: {
    backgroundColor: '#5E8A6E',
    opacity: 0.78,
  },
  waterBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
  },
  oncePerDayHint: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: -6,
  },
  sectionTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 17,
    color: COLORS.text,
    marginTop: 4,
  },
  careGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  careCell: {
    width: '48.2%',
    flexGrow: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
  },
  cellLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  cellValue: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
    marginTop: 3,
  },
  tipCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 13,
  },
  tipTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.primaryDark,
    marginBottom: 3,
  },
  tipBody: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.text,
  },
  petCard: {
    backgroundColor: COLORS.cardCream,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E8DEC8',
  },
  petCardSafe: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#CBE0D1',
  },
  petCardToxic: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: '#ECCAC5',
  },
  petHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  petTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
    flex: 1,
  },
  petStatusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  petStatusText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    color: COLORS.white,
  },
  petRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  petMini: {
    flex: 1,
    minWidth: 120,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: RADIUS.sm,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  petMiniText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.text,
  },
  petNote: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  petLocked: {
    alignItems: 'flex-start',
    gap: 10,
  },
  petLockedText: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  unlockBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.white,
  },
  rescueCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  rescueTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.text,
  },
  rescueIssue: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12.5,
    color: COLORS.terracotta,
    marginTop: -6,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 6,
  },
  stepLocked: {
    opacity: 0.72,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.8,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.text,
  },
  stepDoneText: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  stepDetail: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  followUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingVertical: 10,
    marginTop: 4,
  },
  followUpText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.primaryDark,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  removeText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.danger,
  },
  potPickerCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  potPickerLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  potRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  potSwatchOuter: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  potSwatchSelected: {
    borderColor: COLORS.primaryDark,
  },
  potSwatchInner: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
});
