import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getSpeciesById } from '@/data/species';
import { evaluatePlantMatch } from '@/engine/recommendation';
import { getDict, interpolate, resolveRecText } from '@/i18n';
import { COLORS, FONTS, POT_COLORS, RADIUS, ROOM_SPOTS } from '@/theme';
import type { LightLevel, PotColorHex, RoomSpotKey, SoilCondition } from '@/types/models';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/services/haptics';

const FALLBACK_CUSTOM_PROFILE = {
  idealLight: 'bright_indirect' as LightLevel,
  idealSoil: 'slightly_moist' as SoilCondition,
  wateringDays: 7,
};

export function PlantSetupScreen() {
  const insets = useSafeAreaInsets();
  const speciesId = useAppStore((s) => s.setupSpeciesId);
  const customName = useAppStore((s) => s.setupCustomName);
  const language = useAppStore((s) => s.language);
  const closePlantSetup = useAppStore((s) => s.closePlantSetup);
  const addPlant = useAppStore((s) => s.addPlant);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);

  const species = speciesId && speciesId !== 'custom' ? getSpeciesById(speciesId) : undefined;
  const t = getDict(language);

  const [nickname, setNickname] = useState('');
  const [roomSpot, setRoomSpot] = useState<RoomSpotKey>('living_windowsill');
  const [potColor, setPotColor] = useState<PotColorHex>('#C86D51');
  const [soil, setSoil] = useState<SoilCondition>('slightly_moist');
  const [light, setLight] = useState<LightLevel>('bright_indirect');

  useEffect(() => {
    if (!speciesId) return;
    if (species) {
      setNickname(species.commonName[useAppStore.getState().language].split(' ')[0]);
      setPotColor(species.defaultPotColor);
      setSoil(species.idealSoil);
      setLight(species.idealLight);
    } else if (customName) {
      setNickname(customName);
      setPotColor('#C86D51');
      setSoil('slightly_moist');
      setLight('bright_indirect');
    }
  }, [speciesId, species, customName]);

  const recommendation = useMemo(() => {
    const profile = species ?? FALLBACK_CUSTOM_PROFILE;
    return evaluatePlantMatch(profile, soil, light);
  }, [species, soil, light]);

  if (!speciesId) return null;

  const displayName = customName || species?.commonName[language] || nickname || 'Plant';

  const recBg =
    recommendation.level === 'optimal'
      ? COLORS.primarySoft
      : recommendation.level === 'caution'
        ? COLORS.amberSoft
        : COLORS.dangerSoft;

  const recBorder =
    recommendation.level === 'optimal'
      ? '#BDD9C5'
      : recommendation.level === 'caution'
        ? '#EED39C'
        : '#EBC2BC';

  const recAccent =
    recommendation.level === 'optimal'
      ? COLORS.primaryDark
      : recommendation.level === 'caution'
        ? '#9C6214'
        : COLORS.danger;

  const handleSave = () => {
    const finalNickname = nickname.trim() || displayName.split(' ')[0];
    const nextOffsetDays =
      recommendation.adjustedNextWaterDays === 0
        ? (species?.wateringDays ?? 7)
        : 1;

    const res = addPlant({
      speciesId: species?.id ?? 'custom',
      customSpeciesName: species ? undefined : displayName,
      nickname: finalNickname,
      roomSpot,
      potColor,
      currentSoil: soil,
      currentLight: light,
      wateringDays: species?.wateringDays ?? 7,
      lastWateredAt: new Date(
        Date.now() - (soil === 'dry' ? nextOffsetDays : 1) * 24 * 60 * 60 * 1000,
      ).toISOString(),
    });

    if (!res.ok && res.blockedByLimit) {
      triggerWarningHaptic();
      return;
    }

    triggerSuccessHaptic();
    showToast(interpolate(t.shelf.savedToast, { name: finalNickname }), '🌿', 'success');
    closePlantSetup();
    setActiveTab('shelf');
  };

  return (
    <OverlayContainer visible zIndex={150} animation="slide" onRequestClose={closePlantSetup}>
      <View
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={closePlantSetup}>
            <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          </Pressable>
          <Text style={styles.title}>{t.setup.title}</Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
          {/* Live Potted Preview */}
          <View style={styles.previewCard}>
            <PlantIllustration
              archetype={species?.visualArchetype ?? 'upright_leaf'}
              potColor={potColor}
              bloomColor={species?.bloomColor}
              size={112}
            />
            <Text style={styles.speciesTitle}>{displayName}</Text>
            {species && <Text style={styles.latin}>{species.botanicalName}</Text>}
            <View style={styles.autoBanner}>
              <Text style={styles.autoBannerText}>✨ {t.setup.autoBanner}</Text>
            </View>
          </View>

          {/* Auto-Filled Profile Summary (Zero-friction UX) */}
          <View style={styles.profileRow}>
            <View style={styles.profilePill}>
              <Text style={styles.profileText}>
                💧 {interpolate(t.common.everyDays, { n: species?.wateringDays ?? 7 })}
              </Text>
            </View>
            <View style={styles.profilePill}>
              <Text style={styles.profileText}>
                ☀️ {t.options.light[species?.idealLight ?? 'bright_indirect']}
              </Text>
            </View>
            <View style={styles.profilePill}>
              <Text style={styles.profileText}>
                🪴 {t.options.soil[species?.idealSoil ?? 'slightly_moist']}
              </Text>
            </View>
          </View>

          {/* Nickname */}
          <View style={styles.field}>
            <Text style={styles.label}>{t.setup.nicknameLabel}</Text>
            <TextInput
              value={nickname}
              onChangeText={setNickname}
              placeholder={t.setup.nicknamePlaceholder}
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
            />
          </View>

          {/* Room & Spot */}
          <View style={styles.field}>
            <Text style={styles.label}>{t.setup.roomLabel}</Text>
            <View style={styles.chipsWrap}>
              {ROOM_SPOTS.map((spot) => {
                const active = roomSpot === spot;
                return (
                  <Pressable
                    key={spot}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLightHaptic();
                      setRoomSpot(spot);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.options.room[spot]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Pot Color Picker */}
          <View style={styles.field}>
            <Text style={styles.label}>{t.setup.potLabel}</Text>
            <View style={styles.potRow}>
              {POT_COLORS.map((p) => {
                const selected = potColor === p.hex;
                return (
                  <Pressable
                    key={p.hex}
                    style={[
                      styles.potSwatchOuter,
                      selected && styles.potSwatchSelected,
                    ]}
                    onPress={() => {
                      triggerLightHaptic();
                      setPotColor(p.hex as PotColorHex);
                    }}
                  >
                    <View style={[styles.potSwatchInner, { backgroundColor: p.hex }]} />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Current Soil */}
          <View style={styles.field}>
            <Text style={styles.label}>{t.setup.soilLabel}</Text>
            <View style={styles.chipsWrap}>
              {(['dry', 'slightly_moist', 'wet'] as SoilCondition[]).map((sOpt) => {
                const active = soil === sOpt;
                return (
                  <Pressable
                    key={sOpt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLightHaptic();
                      setSoil(sOpt);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.options.soil[sOpt]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Current Light */}
          <View style={styles.field}>
            <Text style={styles.label}>{t.setup.lightLabel}</Text>
            <View style={styles.chipsWrap}>
              {(['low', 'bright_indirect', 'direct_sun'] as LightLevel[]).map((lOpt) => {
                const active = light === lOpt;
                return (
                  <Pressable
                    key={lOpt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLightHaptic();
                      setLight(lOpt);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.options.light[lOpt]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Live Smart Recommendation Card (Critical Feature!) */}
          <View style={[styles.recCard, { backgroundColor: recBg, borderColor: recBorder }]}>
            <Text style={[styles.recTag, { color: recAccent }]}>{t.setup.recLabel}</Text>
            <Text style={[styles.recHeadline, { color: recAccent }]}>
              {recommendation.level === 'optimal'
                ? '✅ '
                : recommendation.level === 'caution'
                  ? '⚠️ '
                  : '🚨 '}
              {resolveRecText(language, recommendation.headlineKey)}
            </Text>
            <Text style={styles.recBody}>
              {resolveRecText(language, recommendation.messageKey)}
            </Text>
            <Text style={[styles.recNext, { color: recAccent }]}>
              {recommendation.adjustedNextWaterDays === 0
                ? t.setup.waterNowRec
                : interpolate(t.setup.nextWaterIn, { n: recommendation.adjustedNextWaterDays })}
            </Text>
          </View>

          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>🌿 {t.setup.saveCta}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.serifBold,
    fontSize: 21,
    color: COLORS.text,
  },
  body: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
  previewCard: {
    backgroundColor: COLORS.cardCream,
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#EBE2CE',
  },
  speciesTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 21,
    color: COLORS.text,
    marginTop: 2,
    textAlign: 'center',
  },
  latin: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontStyle: 'italic',
    color: COLORS.textMuted,
  },
  autoBanner: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 6,
  },
  autoBannerText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11.5,
    color: COLORS.primaryDark,
  },
  profileRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  profilePill: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  field: {
    gap: 8,
  },
  label: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  input: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONTS.sansMedium,
    fontSize: 14.5,
    color: COLORS.text,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1.2,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  chipText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12.5,
    color: COLORS.text,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  potRow: {
    flexDirection: 'row',
    gap: 12,
  },
  potSwatchOuter: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  potSwatchSelected: {
    borderColor: COLORS.primaryDark,
  },
  potSwatchInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  recCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.2,
    gap: 5,
    marginTop: 4,
  },
  recTag: {
    fontFamily: FONTS.sansBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  recHeadline: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
  },
  recBody: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.text,
  },
  recNext: {
    fontFamily: FONTS.sansBold,
    fontSize: 12.5,
    marginTop: 4,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.white,
  },
});
