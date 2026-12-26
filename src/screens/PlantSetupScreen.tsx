import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/useAppStore';
import { getSpeciesById } from '@/data/species';
import { evaluatePlantMatch } from '@/engine/recommendation';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import type { LightLevel, PotColorHex, RoomSpotKey, SoilCondition } from '@/types/models';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { PlantSetupControls } from '@/components/catalog/PlantSetupControls';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerSuccessHaptic, triggerWarningHaptic } from '@/services/haptics';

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

  if (!speciesId) return null;

  const displayName = customName || species?.commonName[language] || nickname || 'Plant';

  const handleSave = () => {
    const finalNickname = nickname.trim() || displayName.split(' ')[0];
    const recommendation = evaluatePlantMatch(species ?? FALLBACK_CUSTOM_PROFILE, soil, light);
    const nextOffsetDays =
      recommendation.adjustedNextWaterDays === 0 ? (species?.wateringDays ?? 7) : 1;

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
          <Text style={[styles.title, { flexShrink: 1, textAlign: 'center' }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>
            {t.setup.title}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={styles.body}
        >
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

          {/* Auto-Filled Profile Summary */}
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

          <PlantSetupControls
            species={species}
            nickname={nickname}
            onChangeNickname={setNickname}
            roomSpot={roomSpot}
            onChangeRoomSpot={setRoomSpot}
            potColor={potColor}
            onChangePotColor={setPotColor}
            soil={soil}
            onChangeSoil={setSoil}
            light={light}
            onChangeLight={setLight}
          />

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
    paddingHorizontal: 20,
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
    paddingHorizontal: 20,
    paddingBottom: 36,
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
