import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { evaluatePlantMatch } from '@/engine/recommendation';
import { getDict, interpolate, resolveRecText } from '@/i18n';
import { COLORS, FONTS, POT_COLORS, RADIUS, ROOM_SPOTS } from '@/theme';
import type {
  AiCareProfile,
  LightLevel,
  PotColorHex,
  RoomSpotKey,
  SoilCondition,
  Species,
} from '@/types/models';
import { triggerLightHaptic } from '@/services/haptics';

const FALLBACK_PROFILE = {
  idealLight: 'bright_indirect' as LightLevel,
  idealSoil: 'slightly_moist' as SoilCondition,
  wateringDays: 7,
};

interface Props {
  species?: Species;
  aiProfile?: AiCareProfile;
  nickname: string;
  onChangeNickname: (val: string) => void;
  roomSpot: RoomSpotKey;
  onChangeRoomSpot: (val: RoomSpotKey) => void;
  potColor: PotColorHex;
  onChangePotColor: (val: PotColorHex) => void;
  soil: SoilCondition;
  onChangeSoil: (val: SoilCondition) => void;
  light: LightLevel;
  onChangeLight: (val: LightLevel) => void;
}

export function PlantSetupControls({
  species,
  aiProfile,
  nickname,
  onChangeNickname,
  roomSpot,
  onChangeRoomSpot,
  potColor,
  onChangePotColor,
  soil,
  onChangeSoil,
  light,
  onChangeLight,
}: Props) {
  const language = useAppStore((s) => s.language);
  const t = getDict(language);

  const recommendation = useMemo(() => {
    const profile = species ?? aiProfile ?? FALLBACK_PROFILE;
    return evaluatePlantMatch(profile, soil, light);
  }, [species, aiProfile, soil, light]);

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

  return (
    <View style={styles.wrap}>
      {/* Nickname */}
      <View style={styles.field}>
        <Text style={styles.label}>{t.setup.nicknameLabel}</Text>
        <TextInput
          value={nickname}
          onChangeText={onChangeNickname}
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
                  onChangeRoomSpot(spot);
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
                style={[styles.potSwatchOuter, selected && styles.potSwatchSelected]}
                onPress={() => {
                  triggerLightHaptic();
                  onChangePotColor(p.hex as PotColorHex);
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
                  onChangeSoil(sOpt);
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
                  onChangeLight(lOpt);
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

      {/* Live Smart Recommendation Card */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 14,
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
    flexWrap: 'wrap',
    gap: 10,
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
});
