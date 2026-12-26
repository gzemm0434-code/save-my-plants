import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FREE_SHELF_LIMIT, useAppStore } from '@/store/useAppStore';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { getWateringStatus } from '@/utils/careMath';
import { resolvePlantProfile } from '@/utils/plantProfile';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import type { ShelfPlant } from '@/types/models';
import { triggerLightHaptic } from '@/services/haptics';

function chunkIntoTiers(items: ShelfPlant[], size = 3): ShelfPlant[][] {
  if (items.length === 0) return [];
  const tiers: ShelfPlant[][] = [];
  for (let i = 0; i < items.length; i += size) {
    tiers.push(items.slice(i, i + size));
  }
  return tiers;
}

export function ShelfScreen() {
  const insets = useSafeAreaInsets();
  const plants = useAppStore((s) => s.plants);
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const petModeEnabled = useAppStore((s) => s.petModeEnabled);
  const openScanModal = useAppStore((s) => s.openScanModal);
  const openCatalogModal = useAppStore((s) => s.openCatalogModal);
  const setAddSheetOpen = useAppStore((s) => s.setAddSheetOpen);
  const setSelectedPlantId = useAppStore((s) => s.setSelectedPlantId);
  const setPaywallGate = useAppStore((s) => s.setPaywallGate);

  const t = getDict(language);
  const tiers = chunkIntoTiers(plants, 3);

  const handleAddPress = () => {
    triggerLightHaptic();
    if (!isPro && plants.length >= FREE_SHELF_LIMIT) {
      setPaywallGate('shelf_limit');
      return;
    }
    setAddSheetOpen(true);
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
      {/* Hero Emergency Plant Doctor Banner */}
      <LinearGradient
        colors={['#2E6042', '#1E4630']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroLeft}>
          <View style={styles.heroPill}>
            <Text style={styles.heroPillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              🩺 {t.shelf.heroPill}
            </Text>
          </View>
          <Text style={styles.heroTitle}>{t.shelf.heroTitle}</Text>
          <Pressable
            style={styles.heroBtn}
            onPress={() => {
              triggerLightHaptic();
              openScanModal('diagnose');
            }}
          >
            <Text style={styles.heroBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
              📸 {t.shelf.heroCta}
            </Text>
          </Pressable>
        </View>
        <View style={styles.heroArt}>
          <PlantIllustration archetype="monstera" potColor="#C86D51" size={92} isYellowing />
        </View>
      </LinearGradient>

      {/* Pet Mode Active Banner */}
      {petModeEnabled && (
        <View style={styles.petActiveBanner}>
          <Text style={styles.petBannerText}>🐾 {t.shelf.petBannerOn}</Text>
        </View>
      )}

      {/* Cozy Multi-Tier Wooden Shelf Card */}
      <View style={styles.shelfContainer}>
        <View style={styles.shelfHeader}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.titleRow}>
              <Text style={styles.shelfTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {t.shelf.title}
              </Text>
              <Pressable
                style={[styles.quotaPill, isPro && styles.quotaPillPro]}
                onPress={() => {
                  if (!isPro) setPaywallGate('shelf_limit');
                }}
              >
                <Text style={[styles.quotaText, isPro && styles.quotaTextPro]} numberOfLines={1}>
                  {isPro
                    ? t.shelf.proQuota
                    : interpolate(t.shelf.freeQuota, { used: plants.length, max: FREE_SHELF_LIMIT })}
                </Text>
              </Pressable>
            </View>
            <Text style={styles.shelfSubtitle}>{t.shelf.subtitle}</Text>
          </View>

          <Pressable style={styles.addPill} onPress={handleAddPress}>
            <Text style={styles.addPillText} numberOfLines={1}>
              {t.shelf.addBtn}
            </Text>
          </Pressable>
        </View>

        {tiers.length === 0 ? (
          <View style={styles.emptyWrap}>
            {/* Empty Waiting Wooden Shelf Illustration */}
            <View style={styles.emptyShelfStage}>
              <View style={styles.emptyGhostRow}>
                <View style={styles.ghostPot}>
                  <Ionicons name="add" size={20} color="#B8A98E" />
                </View>
                <View style={[styles.ghostPot, styles.ghostPotCenter]}>
                  <Ionicons name="leaf-outline" size={26} color={COLORS.primaryMuted} />
                </View>
                <View style={styles.ghostPot}>
                  <Ionicons name="add" size={20} color="#B8A98E" />
                </View>
              </View>
              <View style={styles.plankWrap}>
                <LinearGradient colors={['#E1BB8E', '#CF9F6D']} style={styles.plankTop} />
                <LinearGradient colors={['#BA8556', '#9D6D42']} style={styles.plankFront} />
              </View>
            </View>

            <Text style={styles.emptyTitle}>{t.shelf.emptyTitle}</Text>
            <Text style={styles.emptyBody}>{t.shelf.emptyBody}</Text>

            <View style={styles.emptyBtns}>
              <Pressable
                style={styles.emptyBtn}
                onPress={() => {
                  triggerLightHaptic();
                  openCatalogModal();
                }}
              >
                <Ionicons name="leaf" size={16} color={COLORS.white} />
                <Text style={styles.emptyBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {t.shelf.emptyCta}
                </Text>
              </Pressable>

              <Pressable
                style={styles.emptySecondaryBtn}
                onPress={() => {
                  triggerLightHaptic();
                  openScanModal('identify');
                }}
              >
                <Ionicons name="camera-outline" size={16} color={COLORS.primaryDark} />
                <Text style={styles.emptySecondaryText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
                  {t.shelf.emptyScanCta}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.tiersStack}>
            {tiers.map((tierPlants, tierIndex) => (
              <View key={`tier-${tierIndex}`} style={styles.tierBlock}>
                <View style={styles.plantsRow}>
                  {tierPlants.map((plant) => {
                    const profile = resolvePlantProfile(plant);
                    const status = getWateringStatus(plant);
                    const isToxic = !(profile.petSafeCats && profile.petSafeDogs);
                    const realPhoto = plant.photoUri || plant.activeDiagnosis?.photoUri;
                    return (
                      <Pressable
                        key={plant.id}
                        style={styles.plantSlot}
                        onPress={() => {
                          triggerLightHaptic();
                          setSelectedPlantId(plant.id);
                        }}
                      >
                        <View style={styles.artWrap}>
                          <PlantIllustration
                            archetype={profile.visualArchetype}
                            potColor={plant.potColor}
                            bloomColor={profile.bloomColor}
                            size={82}
                            isYellowing={status.isOverdue}
                            isDrooping={status.isOverdue}
                          />
                          {realPhoto && !petModeEnabled && (
                            <View style={styles.realPhotoCluster}>
                              <View
                                style={[
                                  styles.miniCheckBadge,
                                  status.wateredToday && styles.miniCheckDone,
                                  status.isOverdue && styles.miniCheckOverdue,
                                ]}
                              >
                                <Ionicons
                                  name={
                                    status.wateredToday
                                      ? 'checkmark'
                                      : status.isOverdue
                                        ? 'alert'
                                        : 'water'
                                  }
                                  size={9}
                                  color={COLORS.white}
                                />
                              </View>
                              <Image
                                source={{ uri: realPhoto }}
                                style={styles.realShelfPhoto}
                                resizeMode="cover"
                              />
                            </View>
                          )}
                          {petModeEnabled ? (
                            <View
                              style={[
                                styles.petOverlayBadge,
                                { backgroundColor: isToxic ? COLORS.danger : COLORS.primary },
                              ]}
                            >
                              <Text style={styles.petOverlayText} numberOfLines={1}>
                                {isToxic ? `⚠ ${t.shelf.toxicBadge}` : `✓ ${t.shelf.safeBadge}`}
                              </Text>
                            </View>
                          ) : status.isOverdue ? (
                            !realPhoto && (
                              <View style={styles.alertBadge}>
                                <Text style={styles.alertBang}>!</Text>
                              </View>
                            )
                          ) : (
                            !realPhoto && (
                              <View
                                style={[
                                  styles.statusDot,
                                  status.isDueToday && { backgroundColor: COLORS.amber },
                                  status.healthState === 'recovering' && { backgroundColor: COLORS.terracotta },
                                ]}
                              />
                            )
                          )}
                        </View>

                        <View style={styles.namePill}>
                          <Text style={styles.plantName} numberOfLines={1}>
                            {plant.nickname}
                          </Text>
                        </View>
                        <Text style={styles.plantSpot} numberOfLines={1}>
                          {t.options.room[plant.roomSpot]}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {Array.from({ length: Math.max(0, 3 - tierPlants.length) }).map((_, i) => (
                    <View key={`empty-${i}`} style={styles.plantSlot} />
                  ))}
                </View>

                <View style={styles.plankWrap}>
                  <LinearGradient colors={['#E1BB8E', '#CF9F6D']} style={styles.plankTop} />
                  <LinearGradient colors={['#BA8556', '#9D6D42']} style={styles.plankFront} />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Friendly quick status footer */}
      {plants.length > 0 && (
        <View style={styles.hintRow}>
          <Ionicons name="sparkles-outline" size={14} color={COLORS.primary} />
          <Text style={styles.hintText}>
            {plants.filter((p) => getWateringStatus(p).isOverdue).length > 0
              ? `${plants.filter((p) => getWateringStatus(p).isOverdue).length} · ${t.shelf.thirstyBadge}`
              : t.care.allCaughtUp}
          </Text>
        </View>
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
  heroCard: {
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  heroLeft: {
    flex: 1,
    gap: 10,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  heroPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    letterSpacing: 0.6,
    color: '#DFF0E4',
  },
  heroTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 21,
    lineHeight: 26,
    color: COLORS.white,
  },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  heroBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.white,
  },
  heroArt: {
    marginLeft: 4,
  },
  petActiveBanner: {
    backgroundColor: COLORS.terracottaSoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#E9C4B8',
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  petBannerText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12.5,
    color: '#8D3C26',
  },
  shelfContainer: {
    backgroundColor: '#F7F2E7',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 22,
    borderWidth: 1,
    borderColor: '#EDE4D2',
    ...SHADOWS.card,
  },
  shelfHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 18,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  shelfTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
  },
  quotaPill: {
    backgroundColor: COLORS.amberSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#F0DCB3',
  },
  quotaPillPro: {
    backgroundColor: COLORS.primarySoft,
    borderColor: '#C5DBC9',
  },
  quotaText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: '#9C6214',
  },
  quotaTextPro: {
    color: COLORS.primary,
  },
  shelfSubtitle: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addPill: {
    backgroundColor: '#768978',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  addPillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.white,
  },
  tiersStack: {
    gap: 24,
  },
  tierBlock: {
    width: '100%',
  },
  plantsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    zIndex: 2,
  },
  plantSlot: {
    width: '32%',
    alignItems: 'center',
  },
  artWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 86,
  },
  statusDot: {
    position: 'absolute',
    top: 8,
    right: 4,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    borderWidth: 1.5,
    borderColor: '#F7F2E7',
  },
  realPhotoCluster: {
    position: 'absolute',
    top: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    zIndex: 5,
  },
  miniCheckBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#F7F2E7',
  },
  miniCheckDone: {
    backgroundColor: COLORS.primaryDark,
  },
  miniCheckOverdue: {
    backgroundColor: COLORS.amber,
  },
  realShelfPhoto: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: COLORS.white,
    backgroundColor: COLORS.primarySoft,
  },
  alertBadge: {
    position: 'absolute',
    top: 4,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.amber,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#F7F2E7',
  },
  alertBang: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.white,
  },
  petOverlayBadge: {
    position: 'absolute',
    top: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  petOverlayText: {
    fontFamily: FONTS.sansBold,
    fontSize: 8.5,
    color: COLORS.white,
  },
  namePill: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 2,
    ...SHADOWS.card,
  },
  plantName: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.text,
  },
  plantSpot: {
    fontFamily: FONTS.sans,
    fontSize: 9.5,
    color: '#6A5B47',
    marginTop: 3,
    marginBottom: 4,
    textAlign: 'center',
  },
  plankWrap: {
    marginTop: -12,
    borderRadius: 6,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  plankTop: {
    height: 10,
  },
  plankFront: {
    height: 9,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10,
  },
  emptyShelfStage: {
    width: '100%',
    marginBottom: 8,
  },
  emptyGhostRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingHorizontal: 10,
    paddingBottom: 14,
    zIndex: 2,
  },
  ghostPot: {
    width: 54,
    height: 56,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBBFA7',
    backgroundColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostPotCenter: {
    width: 66,
    height: 68,
    borderColor: COLORS.sage,
    backgroundColor: 'rgba(231,240,234,0.75)',
  },
  emptyTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 21,
    color: COLORS.text,
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 270,
  },
  emptyBtns: {
    width: '100%',
    gap: 10,
    marginTop: 8,
  },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
  },
  emptyBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.white,
  },
  emptySecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#D6E4DA',
  },
  emptySecondaryText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.primaryDark,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  hintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
});
