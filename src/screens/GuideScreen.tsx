import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '@/store/useAppStore';
import { ALL_SPECIES, getSpeciesCountByCategory } from '@/data/species';
import { SYMPTOMS_GUIDE } from '@/data/symptoms';
import { getDict, interpolate } from '@/i18n';
import { matchesSearch } from '@/utils/search';
import { COLORS, FONTS, RADIUS, SHADOWS } from '@/theme';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import type { PlantCategory, Species } from '@/types/models';
import { triggerLightHaptic, triggerWarningHaptic } from '@/services/haptics';

export function GuideScreen() {
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const petChecksUsed = useAppStore((s) => s.petChecksUsed);
  const revealedPetSpeciesIds = useAppStore((s) => s.revealedPetSpeciesIds);
  const revealPetSafety = useAppStore((s) => s.revealPetSafety);
  const openScanModal = useAppStore((s) => s.openScanModal);
  const openPlantSetup = useAppStore((s) => s.openPlantSetup);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | PlantCategory>('all');
  const [previewSpecies, setPreviewSpecies] = useState<Species | null>(null);

  const t = getDict(language);
  const counts = getSpeciesCountByCategory();

  const filtered = useMemo(() => {
    return ALL_SPECIES.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      return matchesSearch(
        [s.commonName.en, s.commonName.tr, s.commonName.es, s.commonName.de, s.botanicalName, ...s.searchTags],
        query,
      );
    });
  }, [category, query]);

  const handlePetBadgePress = (species: Species) => {
    triggerLightHaptic();
    const ok = revealPetSafety(species.id);
    if (!ok) {
      setPreviewSpecies(null);
      triggerWarningHaptic();
      return;
    }
    setPreviewSpecies(species);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.title}>{t.guide.title}</Text>
          <Text style={styles.subtitle}>{t.guide.subtitle}</Text>
        </View>

        {/* Expandable Symptom Accordion Cards */}
        <View style={styles.symptomList}>
          {SYMPTOMS_GUIDE.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <View key={item.id} style={styles.symptomCard}>
                <Pressable
                  style={styles.symptomTop}
                  onPress={() => {
                    triggerLightHaptic();
                    setExpandedId(expanded ? null : item.id);
                  }}
                >
                  <View style={styles.symptomIcon}>
                    <Text style={{ fontSize: 20 }}>{item.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.symptomTitle}>{item.title[language]}</Text>
                    <Text style={[styles.symptomSub, { color: item.accentColor }]}>
                      {item.subtitle[language]}
                    </Text>
                  </View>
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={COLORS.textSecondary}
                  />
                </Pressable>

                {expanded && (
                  <View style={styles.symptomBody}>
                    <Text style={styles.causeLabel}>{t.guide.possibleCauses}</Text>
                    {item.causes[language].map((c, idx) => (
                      <Text key={idx} style={styles.causeItem}>
                        • {c}
                      </Text>
                    ))}
                    <View style={styles.quickBox}>
                      <Text style={styles.quickBoxLabel}>💡 {t.guide.quickCheckLabel}</Text>
                      <Text style={styles.quickBoxText}>{item.quickCheck[language]}</Text>
                    </View>
                    <Pressable
                      style={styles.scanShortcut}
                      onPress={() => {
                        triggerLightHaptic();
                        openScanModal('diagnose');
                      }}
                    >
                      <Text style={styles.scanShortcutText}>📸 {t.guide.quickScanBtn}</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Search + Filter Pills */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={COLORS.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.guide.searchPlaceholder}
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </Pressable>
          )}
        </View>

        <View style={styles.filters}>
          {(
            [
              ['all', interpolate(t.catalog.all, { n: counts.all })],
              ['plant', `🌿 ${interpolate(t.catalog.plants, { n: counts.plant })}`],
              ['flower', `🌸 ${interpolate(t.catalog.flowers, { n: counts.flower })}`],
            ] as const
          ).map(([key, label]) => {
            const active = category === key;
            return (
              <Pressable
                key={key}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => {
                  triggerLightHaptic();
                  setCategory(key);
                }}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Searchable 100-Species List with Pet Safety Pills */}
        <View style={styles.speciesList}>
          {filtered.map((species) => {
            const unlocked = isPro || revealedPetSpeciesIds.includes(species.id);
            const isSafe = species.petSafeCats && species.petSafeDogs;
            const lightShort =
              species.idealLight === 'low'
                ? 'low'
                : species.idealLight === 'direct_sun'
                  ? 'sun'
                  : 'indirect';

            return (
              <Pressable
                key={species.id}
                style={styles.speciesRow}
                onPress={() => {
                  triggerLightHaptic();
                  setPreviewSpecies(species);
                }}
              >
                <View style={styles.speciesThumb}>
                  <PlantIllustration
                    archetype={species.visualArchetype}
                    potColor={species.defaultPotColor}
                    bloomColor={species.bloomColor}
                    size={42}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.speciesName} numberOfLines={1}>
                    {species.commonName[language]}
                  </Text>
                  <Text style={styles.speciesMeta}>
                    💧 {species.wateringDays}d · {lightShort}
                  </Text>
                </View>

                <Pressable
                  style={[
                    styles.petBadge,
                    unlocked
                      ? isSafe
                        ? styles.petSafePill
                        : styles.petToxicPill
                      : styles.petFreePill,
                  ]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handlePetBadgePress(species);
                  }}
                >
                  <Text
                    style={[
                      styles.petBadgeText,
                      unlocked && { color: isSafe ? COLORS.primaryDark : COLORS.danger },
                    ]}
                  >
                    🐾{' '}
                    {unlocked
                      ? isSafe
                        ? t.detail.safe
                        : t.detail.toxic
                      : petChecksUsed === 0
                        ? t.guide.oneFreePill
                        : t.guide.proPill}
                  </Text>
                  {!unlocked && petChecksUsed > 0 && (
                    <Ionicons name="lock-closed" size={10} color={COLORS.amber} />
                  )}
                </Pressable>
              </Pressable>
            );
          })}
          {filtered.length === 0 && (
            <Text style={styles.emptyText}>{t.catalog.noResults}</Text>
          )}
        </View>
      </ScrollView>

      {/* Quick Species Care Preview Modal */}
      <Modal
        visible={Boolean(previewSpecies)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewSpecies(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setPreviewSpecies(null)}>
          {previewSpecies && (
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalTop}>
                <View style={styles.modalThumb}>
                  <PlantIllustration
                    archetype={previewSpecies.visualArchetype}
                    potColor={previewSpecies.defaultPotColor}
                    bloomColor={previewSpecies.bloomColor}
                    size={76}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalName}>{previewSpecies.commonName[language]}</Text>
                  <Text style={styles.modalLatin}>{previewSpecies.botanicalName}</Text>
                  <Text style={styles.modalMeta}>
                    💧 {interpolate(t.common.everyDays, { n: previewSpecies.wateringDays })} ·{' '}
                    {t.options.difficulty[previewSpecies.difficulty]}
                  </Text>
                </View>
              </View>

              <Text style={styles.modalTip}>{previewSpecies.careTip[language]}</Text>

              {isPro || revealedPetSpeciesIds.includes(previewSpecies.id) ? (
                <View
                  style={[
                    styles.modalPetBox,
                    {
                      backgroundColor:
                        previewSpecies.petSafeCats && previewSpecies.petSafeDogs
                          ? COLORS.primarySoft
                          : COLORS.dangerSoft,
                    },
                  ]}
                >
                  <Text style={styles.modalPetTitle}>
                    🐾{' '}
                    {previewSpecies.petSafeCats && previewSpecies.petSafeDogs
                      ? t.shelf.safeBadge
                      : t.shelf.toxicBadge}
                  </Text>
                  <Text style={styles.modalPetNote}>{previewSpecies.toxicityNote[language]}</Text>
                </View>
              ) : (
                <Pressable
                  style={styles.modalUnlockBtn}
                  onPress={() => handlePetBadgePress(previewSpecies)}
                >
                  <Text style={styles.modalUnlockText}>
                    🐾 {petChecksUsed === 0 ? t.detail.revealFreeCta : t.detail.unlockProCta}
                  </Text>
                </Pressable>
              )}

              <Pressable
                style={styles.modalAddBtn}
                onPress={() => {
                  const id = previewSpecies.id;
                  setPreviewSpecies(null);
                  openPlantSetup(id);
                }}
              >
                <Text style={styles.modalAddText}>{t.guide.addFromGuide}</Text>
              </Pressable>
            </Pressable>
          )}
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 120,
    gap: 14,
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 25,
    color: COLORS.text,
  },
  subtitle: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  symptomList: {
    gap: 10,
  },
  symptomCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  symptomTop: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    gap: 12,
  },
  symptomIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  symptomTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
  },
  symptomSub: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    marginTop: 1,
  },
  symptomBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0ECE2',
    paddingTop: 12,
  },
  causeLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  causeItem: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.text,
    lineHeight: 18,
  },
  quickBox: {
    backgroundColor: COLORS.bgWarm,
    borderRadius: RADIUS.md,
    padding: 10,
    marginTop: 2,
  },
  quickBoxLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 11.5,
    color: COLORS.primaryDark,
    marginBottom: 2,
  },
  quickBoxText: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.text,
  },
  scanShortcut: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  scanShortcutText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.white,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.text,
    padding: 0,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  filterText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.text,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  speciesList: {
    gap: 9,
  },
  speciesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  speciesThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speciesName: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.text,
  },
  speciesMeta: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  petBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  petFreePill: {
    backgroundColor: COLORS.amberSoft,
  },
  petSafePill: {
    backgroundColor: COLORS.primarySoft,
  },
  petToxicPill: {
    backgroundColor: COLORS.dangerSoft,
  },
  petBadgeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: '#9C6214',
  },
  emptyText: {
    textAlign: 'center',
    fontFamily: FONTS.sans,
    color: COLORS.textMuted,
    paddingVertical: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18,32,23,0.44)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: COLORS.bg,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    ...SHADOWS.floating,
  },
  modalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalThumb: {
    width: 80,
    height: 80,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalName: {
    fontFamily: FONTS.serifBold,
    fontSize: 20,
    color: COLORS.text,
  },
  modalLatin: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontStyle: 'italic',
    color: COLORS.textMuted,
  },
  modalMeta: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    color: COLORS.primary,
    marginTop: 4,
  },
  modalTip: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  modalPetBox: {
    borderRadius: RADIUS.md,
    padding: 12,
    gap: 3,
  },
  modalPetTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    color: COLORS.text,
  },
  modalPetNote: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
  },
  modalUnlockBtn: {
    backgroundColor: COLORS.amberSoft,
    borderRadius: RADIUS.pill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  modalUnlockText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: '#8C5710',
  },
  modalAddBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalAddText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.white,
  },
});
