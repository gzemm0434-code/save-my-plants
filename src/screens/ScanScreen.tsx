import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '@/store/useAppStore';
import { DEMO_SCENARIOS } from '@/data/demoScenarios';
import { getSpeciesById } from '@/data/species';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import type {
  DemoScenario,
  DiagnosisResult,
  LightLevel,
  SoilCondition,
} from '@/types/models';
import { diagnosePlantLeaf } from '@/services/aiDoctor';
import { scheduleThreeDayFollowUp } from '@/services/notifications';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/services/haptics';

type ScanStep = 'viewfinder' | 'verify' | 'result';

export function ScanScreen() {
  const insets = useSafeAreaInsets();
  const open = useAppStore((s) => s.scanModalOpen);
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const petChecksUsed = useAppStore((s) => s.petChecksUsed);
  const revealedPetSpeciesIds = useAppStore((s) => s.revealedPetSpeciesIds);
  const closeScanModal = useAppStore((s) => s.closeScanModal);
  const addPlant = useAppStore((s) => s.addPlant);
  const incrementAiScans = useAppStore((s) => s.incrementAiScans);
  const revealPetSafety = useAppStore((s) => s.revealPetSafety);
  const setPaywallGate = useAppStore((s) => s.setPaywallGate);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);

  const [step, setStep] = useState<ScanStep>('viewfinder');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [demo, setDemo] = useState<DemoScenario | null>(null);
  const [soil, setSoil] = useState<SoilCondition | null>(null);
  const [light, setLight] = useState<LightLevel | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [enableReminder, setEnableReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  const beamAnim = useRef(new Animated.Value(0)).current;
  const t = getDict(language);

  useEffect(() => {
    if (!open || step !== 'viewfinder') return;
    beamAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beamAnim, { toValue: 1, duration: 2200, useNativeDriver: true }),
        Animated.timing(beamAnim, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [open, step, beamAnim]);

  const resetAll = () => {
    setStep('viewfinder');
    setPhotoUri(undefined);
    setDemo(null);
    setSoil(null);
    setLight(null);
    setAnalyzing(false);
    setDiagnosis(null);
    setEnableReminder(true);
  };

  const handleClose = () => {
    resetAll();
    closeScanModal();
  };

  const pickFromGallery = async () => {
    triggerLightHaptic();
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast(t.scan.galleryDenied, '📷', 'warning');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
      setDemo(null);
      setSoil(null);
      setLight(null);
      setStep('verify');
    }
  };

  const takePhoto = async () => {
    triggerLightHaptic();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast(t.scan.cameraDenied, '📸', 'warning');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setPhotoUri(res.assets[0].uri);
      setDemo(null);
      setSoil(null);
      setLight(null);
      setStep('verify');
    }
  };

  const selectDemo = (scenario: DemoScenario) => {
    triggerLightHaptic();
    setDemo(scenario);
    setPhotoUri(undefined);
    setSoil(scenario.defaultSoil);
    setLight(scenario.defaultLight);
    setStep('verify');
  };

  const runDiagnosis = async () => {
    if (!soil || !light) return;
    triggerLightHaptic();
    setAnalyzing(true);
    try {
      const result = await diagnosePlantLeaf({
        photoUri,
        preferredSpeciesId: demo?.speciesId,
        forcedIssueKey: demo?.issueKey,
        soil,
        light,
      });
      incrementAiScans();
      setDiagnosis(result);
      setStep('result');
      triggerSuccessHaptic();
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToShelf = async () => {
    if (!diagnosis || saving) return;
    const { isPro: currentPro, plants: currentPlants } = useAppStore.getState();
    if (!currentPro && currentPlants.length >= 3) {
      setPaywallGate('shelf_limit');
      triggerWarningHaptic();
      return;
    }

    setSaving(true);
    try {
      const species = getSpeciesById(diagnosis.identifiedSpeciesId ?? 'monstera-deliciosa');
      const plantName = species ? species.commonName[language].split(' ')[0] : diagnosis.identifiedName;

      let notificationId: string | undefined;
      if (enableReminder) {
        notificationId = await scheduleThreeDayFollowUp(
          plantName,
          t.detail.followUpTitle,
          t.scan.reminderToggleTitle,
        );
      }

      const finalDiagnosis: DiagnosisResult = {
        ...diagnosis,
        followUpDueAt: enableReminder
          ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
        followUpDone: false,
        notificationId,
      };

      const res = addPlant({
        speciesId: species?.id ?? 'monstera-deliciosa',
        nickname: plantName,
        roomSpot: 'living_windowsill',
        potColor: species?.defaultPotColor ?? '#C86D51',
        currentSoil: diagnosis.soilInput,
        currentLight: diagnosis.lightInput,
        wateringDays: species?.wateringDays ?? 7,
        lastWateredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        activeDiagnosis: finalDiagnosis,
      });

      if (!res.ok && res.blockedByLimit) {
        triggerWarningHaptic();
        return;
      }

      triggerSuccessHaptic();
      showToast(interpolate(t.shelf.savedToast, { name: plantName }), '🌿', 'success');
      handleClose();
      setActiveTab('shelf');
    } finally {
      setSaving(false);
    }
  };

  const diagSpecies = getSpeciesById(diagnosis?.identifiedSpeciesId);
  const petUnlocked = Boolean(
    diagSpecies && (isPro || revealedPetSpeciesIds.includes(diagSpecies.id)),
  );
  const petSafe = diagSpecies ? diagSpecies.petSafeCats && diagSpecies.petSafeDogs : true;

  return (
    <OverlayContainer visible={open} zIndex={140} animation="slide" onRequestClose={handleClose}>
      <View
        style={[
          styles.container,
          step === 'viewfinder' ? styles.darkBg : styles.lightBg,
          { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        {/* Modal Header */}
        <View style={styles.header}>
          <Pressable
            style={[styles.closeCircle, step === 'viewfinder' && styles.closeCircleDark]}
            onPress={() => {
              if (step === 'verify') {
                setStep('viewfinder');
              } else {
                handleClose();
              }
            }}
          >
            <Ionicons
              name={step === 'verify' ? 'arrow-back' : 'close'}
              size={20}
              color={step === 'viewfinder' ? COLORS.white : COLORS.text}
            />
          </Pressable>
          <Text style={[styles.headerTitle, step !== 'viewfinder' && { color: COLORS.text }]}>
            {step === 'viewfinder'
              ? t.scan.title
              : step === 'verify'
                ? t.scan.verifyTitle
                : t.scan.resultTitle}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        {/* STEP 1: DARK VIEWFINDER + 4 QUICK DEMO SCENARIOS */}
        {step === 'viewfinder' && (
          <View style={styles.viewfinderWrap}>
            <View style={styles.frame}>
              <PlantIllustration archetype="monstera" potColor="#C86D51" size={160} isYellowing />
              <Animated.View
                style={[
                  styles.beam,
                  {
                    transform: [
                      {
                        translateY: beamAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [-110, 110],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={['rgba(122,255,178,0)', '#80FFB5', 'rgba(122,255,178,0)']}
                  style={{ height: 4, width: '100%' }}
                />
              </Animated.View>

              <View style={styles.hintPill}>
                <Text style={styles.hintText}>{t.scan.hint}</Text>
              </View>
            </View>

            {/* Camera Controls */}
            <View style={styles.controlsRow}>
              <Pressable style={styles.sideCtrl} onPress={pickFromGallery}>
                <View style={styles.galleryBox}>
                  <Text style={{ fontSize: 22 }}>🖼️</Text>
                </View>
                <Text style={styles.sideCtrlLabel}>{t.scan.gallery}</Text>
              </Pressable>

              <Pressable style={styles.shutterOuter} onPress={takePhoto}>
                <View style={styles.shutterInner} />
              </Pressable>

              <View style={styles.sideCtrl}>
                <Text style={styles.aiTag}>{t.scan.aiTag}</Text>
              </View>
            </View>

            {/* 4 Quick Demo Scenarios */}
            <View style={styles.demoSection}>
              <Text style={styles.demoHeader}>{t.scan.demoHeader}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.demoScroll}
              >
                {DEMO_SCENARIOS.map((sc) => (
                  <Pressable
                    key={sc.id}
                    style={styles.demoCard}
                    onPress={() => selectDemo(sc)}
                  >
                    <View style={styles.demoThumb}>
                      <PlantIllustration
                        archetype={sc.archetype}
                        potColor="#C86D51"
                        size={42}
                        isYellowing={sc.isYellowing}
                        isDrooping={sc.isDrooping}
                        hasSpots={sc.hasSpots}
                        hasWebs={sc.hasWebs}
                      />
                    </View>
                    <View>
                      <Text style={styles.demoTitle}>{sc.title[language]}</Text>
                      <Text style={styles.demoSub}>{sc.subtitle[language]}</Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        )}

        {/* STEP 2: MANDATORY 2-TAP VERIFICATION (Anti-Misdiagnosis UX) */}
        {step === 'verify' && (
          <ScrollView contentContainerStyle={styles.verifyBody} showsVerticalScrollIndicator={false}>
            <View style={styles.previewBox}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.previewImage} />
              ) : (
                <PlantIllustration
                  archetype={demo?.archetype ?? 'monstera'}
                  potColor="#C86D51"
                  size={120}
                  isYellowing={demo?.isYellowing}
                  isDrooping={demo?.isDrooping}
                  hasSpots={demo?.hasSpots}
                  hasWebs={demo?.hasWebs}
                />
              )}
              {demo && (
                <Text style={styles.previewTag}>
                  {demo.title[language]} · {demo.subtitle[language]}
                </Text>
              )}
            </View>

            <Text style={styles.verifySub}>{t.scan.verifySub}</Text>

            <Text style={styles.qLabel}>1. {t.scan.soilQuestion}</Text>
            <View style={styles.chipsRow}>
              {(['dry', 'slightly_moist', 'wet'] as SoilCondition[]).map((opt) => {
                const active = soil === opt;
                return (
                  <Pressable
                    key={opt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLightHaptic();
                      setSoil(opt);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.options.soil[opt]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.qLabel}>2. {t.scan.lightQuestion}</Text>
            <View style={styles.chipsRow}>
              {(['low', 'bright_indirect', 'direct_sun'] as LightLevel[]).map((opt) => {
                const active = light === opt;
                return (
                  <Pressable
                    key={opt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => {
                      triggerLightHaptic();
                      setLight(opt);
                    }}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {t.options.light[opt]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[styles.analyzeBtn, (!soil || !light || analyzing) && { opacity: 0.55 }]}
              disabled={!soil || !light || analyzing}
              onPress={runDiagnosis}
            >
              {analyzing ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <ActivityIndicator color={COLORS.white} />
                  <Text style={styles.analyzeText}>{t.scan.analyzing}</Text>
                </View>
              ) : (
                <Text style={styles.analyzeText}>🩺 {t.scan.analyzeCta}</Text>
              )}
            </Pressable>
          </ScrollView>
        )}

        {/* STEP 3: DIAGNOSIS RESULT + 3-STEP RESCUE PLAN */}
        {step === 'result' && diagnosis && (
          <ScrollView contentContainerStyle={styles.resultBody} showsVerticalScrollIndicator={false}>
            <View style={styles.resultCard}>
              <View style={styles.badgeRow}>
                <View style={styles.sourcePill}>
                  <Text style={styles.sourceText}>
                    {diagnosis.source === 'gemini' ? t.scan.sourceGemini : t.scan.sourceMock}
                  </Text>
                </View>
                <View
                  style={[
                    styles.urgencyPill,
                    {
                      backgroundColor:
                        diagnosis.urgency === 'high'
                          ? COLORS.dangerSoft
                          : diagnosis.urgency === 'medium'
                            ? COLORS.amberSoft
                            : COLORS.primarySoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.urgencyText,
                      {
                        color:
                          diagnosis.urgency === 'high'
                            ? COLORS.danger
                            : diagnosis.urgency === 'medium'
                              ? '#A16207'
                              : COLORS.primaryDark,
                      },
                    ]}
                  >
                    {t.scan.urgencyLabel}:{' '}
                    {diagnosis.urgency === 'high'
                      ? t.scan.urgencyHigh
                      : diagnosis.urgency === 'medium'
                        ? t.scan.urgencyMedium
                        : t.scan.urgencyLow}
                  </Text>
                </View>
              </View>

              <Text style={styles.resultIssue}>{diagnosis.issueTitle[language]}</Text>
              <Text style={styles.resultSpecies}>
                {t.scan.speciesDetected}:{' '}
                {diagSpecies ? diagSpecies.commonName[language] : diagnosis.identifiedName}
              </Text>
              <Text style={styles.resultSummary}>{diagnosis.summary[language]}</Text>
            </View>

            {/* Pet Safety Card respecting 1 Free Check */}
            {diagSpecies && (
              <Pressable
                style={[
                  styles.petResultCard,
                  petUnlocked &&
                    (petSafe
                      ? { backgroundColor: COLORS.primarySoft }
                      : { backgroundColor: COLORS.dangerSoft }),
                ]}
                onPress={() => {
                  if (!petUnlocked) {
                    const ok = revealPetSafety(diagSpecies.id);
                    if (!ok) triggerWarningHaptic();
                  }
                }}
              >
                <Text style={styles.petResultTitle}>
                  🐾 {t.detail.petSafetyTitle}:{' '}
                  {petUnlocked
                    ? petSafe
                      ? t.shelf.safeBadge
                      : t.shelf.toxicBadge
                    : petChecksUsed === 0
                      ? t.guide.oneFreePill
                      : 'PRO 🔒'}
                </Text>
                {petUnlocked && (
                  <Text style={styles.petResultNote}>{diagSpecies.toxicityNote[language]}</Text>
                )}
              </Pressable>
            )}

            {/* 3-Step Rescue Plan (Step 1 preview free; full unlock drives PRO) */}
            <View style={styles.rescueBox}>
              <Text style={styles.rescueBoxTitle}>📋 {t.scan.rescueTitle}</Text>
              {diagnosis.rescueSteps.map((rs, idx) => {
                const locked = !isPro && idx > 0;
                return (
                  <View key={rs.id} style={[styles.rescueStep, locked && styles.rescueStepLocked]}>
                    <View style={[styles.stepNum, locked && { backgroundColor: COLORS.amberSoft }]}>
                      <Text style={[styles.stepNumText, locked && { color: COLORS.amber }]}>
                        {locked ? '🔒' : String(idx + 1)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rsTitle}>
                        {locked ? t.scan.unlockRescueTitle : rs.title[language]}
                      </Text>
                      <Text style={styles.rsDetail}>
                        {locked ? t.scan.unlockRescueSub : rs.detail[language]}
                      </Text>
                    </View>
                  </View>
                );
              })}

              {!isPro && (
                <Pressable
                  style={styles.unlockStepsBtn}
                  onPress={() => setPaywallGate('rescue_guide')}
                >
                  <Text style={styles.unlockStepsText}>👑 {t.scan.unlockRescueTitle}</Text>
                </Pressable>
              )}
            </View>

            {/* 3-Day Check-In Reminder Toggle */}
            <View style={styles.reminderCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.remTitle}>🔔 {t.scan.reminderToggleTitle}</Text>
                <Text style={styles.remSub}>{t.scan.reminderToggleSub}</Text>
              </View>
              <Switch
                value={enableReminder}
                onValueChange={(v) => {
                  triggerLightHaptic();
                  setEnableReminder(v);
                }}
                trackColor={{ false: '#D4CFC2', true: COLORS.primary }}
                thumbColor={COLORS.white}
              />
            </View>

            <Pressable
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              disabled={saving}
              onPress={handleSaveToShelf}
            >
              <Text style={styles.saveBtnText}>🌿 {t.scan.saveToShelfCta}</Text>
            </Pressable>

            <Pressable style={styles.rescanBtn} onPress={resetAll}>
              <Text style={styles.rescanText}>{t.scan.rescanCta}</Text>
            </Pressable>
          </ScrollView>
        )}
      </View>
    </OverlayContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  darkBg: {
    backgroundColor: COLORS.darkBg,
  },
  lightBg: {
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  closeCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeCircleDark: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 20,
    color: COLORS.white,
  },
  viewfinderWrap: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  frame: {
    height: '48%',
    borderRadius: 28,
    backgroundColor: '#192F22',
    borderWidth: 1,
    borderColor: '#2A4B37',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  beam: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  hintPill: {
    position: 'absolute',
    bottom: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  hintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.white,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginVertical: 14,
  },
  sideCtrl: {
    width: 68,
    alignItems: 'center',
    gap: 5,
  },
  galleryBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideCtrlLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.82)',
  },
  shutterOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FAF8F3',
  },
  aiTag: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
  },
  demoSection: {
    gap: 10,
    paddingBottom: 6,
  },
  demoHeader: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    letterSpacing: 0.7,
    color: 'rgba(255,255,255,0.72)',
  },
  demoScroll: {
    gap: 10,
    paddingRight: 16,
  },
  demoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 10,
    paddingRight: 16,
  },
  demoThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: COLORS.white,
  },
  demoSub: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 1,
  },
  verifyBody: {
    paddingHorizontal: 18,
    paddingBottom: 32,
    gap: 14,
  },
  previewBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 22,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  previewImage: {
    width: 150,
    height: 150,
    borderRadius: 18,
  },
  previewTag: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12.5,
    color: COLORS.primaryDark,
  },
  verifySub: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  qLabel: {
    fontFamily: FONTS.sansBold,
    fontSize: 14.5,
    color: COLORS.text,
    marginTop: 4,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primaryDark,
    borderColor: COLORS.primaryDark,
  },
  chipText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13,
    color: COLORS.text,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  analyzeBtn: {
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  analyzeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
  },
  resultBody: {
    paddingHorizontal: 18,
    paddingBottom: 32,
    gap: 14,
  },
  resultCard: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sourcePill: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  sourceText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.primaryDark,
  },
  urgencyPill: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  urgencyText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
  },
  resultIssue: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
    marginTop: 2,
  },
  resultSpecies: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.primary,
  },
  resultSummary: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  petResultCard: {
    backgroundColor: COLORS.amberSoft,
    borderRadius: 16,
    padding: 14,
    gap: 4,
  },
  petResultTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  petResultNote: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  rescueBox: {
    backgroundColor: COLORS.card,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  rescueBoxTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.text,
  },
  rescueStep: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  rescueStepLocked: {
    opacity: 0.72,
  },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.primaryDark,
  },
  rsTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  rsDetail: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  unlockStepsBtn: {
    backgroundColor: COLORS.amberSoft,
    borderRadius: RADIUS.pill,
    paddingVertical: 11,
    alignItems: 'center',
  },
  unlockStepsText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: '#8A540E',
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primarySoft,
    borderRadius: 18,
    padding: 14,
  },
  remTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.text,
  },
  remSub: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.white,
  },
  rescanBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  rescanText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
});
