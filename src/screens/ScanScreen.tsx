import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useAppStore } from '@/store/useAppStore';
import { getSpeciesById } from '@/data/species';
import { evaluatePlantMatch } from '@/engine/recommendation';
import { getDict, interpolate } from '@/i18n';
import { COLORS, FONTS, RADIUS } from '@/theme';
import type {
  DiagnosisResult,
  IdentifyResult,
  LightLevel,
  PotColorHex,
  RoomSpotKey,
  SoilCondition,
} from '@/types/models';
import { diagnosePlantLeaf, identifyPlantSpecies } from '@/services/aiDoctor';
import { scheduleThreeDayFollowUp } from '@/services/notifications';
import { PlantIllustration } from '@/components/illustrations/PlantIllustration';
import { PlantSetupControls } from '@/components/catalog/PlantSetupControls';
import { OverlayContainer } from '@/components/ui/OverlayContainer';
import {
  triggerLightHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/services/haptics';

type ScanStep = 'camera' | 'verify' | 'loading_identify' | 'result';

export function ScanScreen() {
  const insets = useSafeAreaInsets();
  const open = useAppStore((s) => s.scanModalOpen);
  const scanMode = useAppStore((s) => s.scanMode);
  const presetSpeciesId = useAppStore((s) => s.scanPresetSpeciesId);
  const language = useAppStore((s) => s.language);
  const isPro = useAppStore((s) => s.isPro);
  const petChecksUsed = useAppStore((s) => s.petChecksUsed);
  const revealedPetSpeciesIds = useAppStore((s) => s.revealedPetSpeciesIds);
  const closeScanModal = useAppStore((s) => s.closeScanModal);
  const openCatalogModal = useAppStore((s) => s.openCatalogModal);
  const addPlant = useAppStore((s) => s.addPlant);
  const incrementAiScans = useAppStore((s) => s.incrementAiScans);
  const revealPetSafety = useAppStore((s) => s.revealPetSafety);
  const setPaywallGate = useAppStore((s) => s.setPaywallGate);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const autoPromptedRef = useRef(false);

  const [step, setStep] = useState<ScanStep>('camera');
  const [photoUri, setPhotoUri] = useState<string | undefined>();
  const [photoBase64, setPhotoBase64] = useState<string | undefined>();
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  // Diagnose flow state
  const [soil, setSoil] = useState<SoilCondition | null>(null);
  const [light, setLight] = useState<LightLevel | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [enableReminder, setEnableReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  // Identify + Setup flow state (mirrors normal Add Plant features)
  const [identified, setIdentified] = useState<IdentifyResult | null>(null);
  const [nickname, setNickname] = useState('');
  const [roomSpot, setRoomSpot] = useState<RoomSpotKey>('living_windowsill');
  const [potColor, setPotColor] = useState<PotColorHex>('#C86D51');
  const [setupSoil, setSetupSoil] = useState<SoilCondition>('slightly_moist');
  const [setupLight, setSetupLight] = useState<LightLevel>('bright_indirect');

  const beamAnim = useRef(new Animated.Value(0)).current;
  const t = getDict(language);

  const resetAll = useCallback(() => {
    setStep('camera');
    setPhotoUri(undefined);
    setPhotoBase64(undefined);
    setCapturing(false);
    setCameraError(false);
    setSoil(null);
    setLight(null);
    setAnalyzing(false);
    setDiagnosis(null);
    setIdentified(null);
    setEnableReminder(true);
    setSaving(false);
    setNickname('');
    setRoomSpot('living_windowsill');
    setPotColor('#C86D51');
    setSetupSoil('slightly_moist');
    setSetupLight('bright_indirect');
  }, []);

  const handleClose = useCallback(() => {
    autoPromptedRef.current = false;
    resetAll();
    closeScanModal();
  }, [resetAll, closeScanModal]);

  const runIdentifyForPhoto = useCallback(
    async (uri?: string, base64?: string) => {
      setStep('loading_identify');
      try {
        const res = await identifyPlantSpecies({
          photoUri: uri,
          photoBase64: base64,
          preferredSpeciesId: presetSpeciesId,
        });
        incrementAiScans();
        setIdentified(res);
        const sp = res.speciesId !== 'custom' ? getSpeciesById(res.speciesId) : undefined;
        const lang = useAppStore.getState().language;
        setNickname(sp ? sp.commonName[lang].split(' ')[0] : res.speciesName.split(' ')[0]);
        setPotColor(sp?.defaultPotColor ?? '#C86D51');
        setSetupSoil(sp?.idealSoil ?? 'slightly_moist');
        setSetupLight(sp?.idealLight ?? 'bright_indirect');
        setStep('result');
        triggerSuccessHaptic();
      } catch {
        setStep('camera');
      }
    },
    [incrementAiScans, presetSpeciesId],
  );

  const handlePhotoCaptured = useCallback(
    (uri: string, base64?: string | null) => {
      setPhotoUri(uri);
      setPhotoBase64(base64 ?? undefined);
      if (scanMode === 'identify') {
        void runIdentifyForPhoto(uri, base64 ?? undefined);
      } else {
        setSoil(null);
        setLight(null);
        setStep('verify');
      }
    },
    [scanMode, runIdentifyForPhoto],
  );

  // Prompt camera permission once when ScanScreen opens on native devices
  useEffect(() => {
    if (!open) {
      autoPromptedRef.current = false;
      return;
    }
    if (
      Platform.OS !== 'web' &&
      permission &&
      !permission.granted &&
      permission.canAskAgain &&
      !autoPromptedRef.current
    ) {
      autoPromptedRef.current = true;
      void requestPermission();
    }
  }, [open, permission, requestPermission]);

  const handleRequestPermission = useCallback(async () => {
    triggerLightHaptic();
    if (permission && !permission.canAskAgain) {
      try {
        await Linking.openSettings();
      } catch {
        showToast(t.scan.cameraDenied, '📸', 'warning');
      }
      return;
    }
    const res = await requestPermission();
    if (!res.granted) {
      showToast(t.scan.cameraDenied, '📸', 'warning');
    }
  }, [permission, requestPermission, showToast, t.scan.cameraDenied]);

  const handleShutter = useCallback(async () => {
    if (capturing) return;
    triggerLightHaptic();
    if (!permission?.granted || cameraError) {
      await handleRequestPermission();
      return;
    }
    if (!cameraRef.current) {
      showToast(t.scan.captureFailed, '📸', 'warning');
      return;
    }
    setCapturing(true);
    try {
      const pic = await cameraRef.current.takePictureAsync({
        quality: 0.65,
        base64: true,
      });
      if (pic?.uri) {
        handlePhotoCaptured(pic.uri, pic.base64);
      } else {
        showToast(t.scan.captureFailed, '📸', 'warning');
      }
    } catch {
      triggerWarningHaptic();
      showToast(t.scan.captureFailed, '📸', 'warning');
    } finally {
      setCapturing(false);
    }
  }, [
    capturing,
    permission?.granted,
    cameraError,
    handleRequestPermission,
    handlePhotoCaptured,
    showToast,
    t.scan.captureFailed,
  ]);

  const pickFromGallery = useCallback(async () => {
    triggerLightHaptic();
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast(t.scan.galleryDenied, '🖼️', 'warning');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.65,
      base64: true,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      handlePhotoCaptured(res.assets[0].uri, res.assets[0].base64);
    }
  }, [handlePhotoCaptured, showToast, t.scan.galleryDenied]);

  useEffect(() => {
    if (!open || (step !== 'camera' && step !== 'loading_identify')) return;
    beamAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beamAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(beamAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [open, step, beamAnim]);

  const runDiagnosis = async () => {
    if (!soil || !light) return;
    triggerLightHaptic();
    setAnalyzing(true);
    try {
      const result = await diagnosePlantLeaf({
        photoUri,
        photoBase64,
        preferredSpeciesId: presetSpeciesId,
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

  const handleSaveDiagnosisToShelf = async () => {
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
      const plantName = species
        ? species.commonName[language].split(' ')[0]
        : diagnosis.identifiedName;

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

  const handleSaveIdentifiedToShelf = () => {
    if (!identified) return;
    const sp = identified.speciesId !== 'custom' ? getSpeciesById(identified.speciesId) : undefined;
    const displayName = sp ? sp.commonName[language] : identified.speciesName;
    const finalNickname = nickname.trim() || displayName.split(' ')[0];
    const rec = evaluatePlantMatch(
      sp ?? { idealLight: 'bright_indirect', idealSoil: 'slightly_moist', wateringDays: 7 },
      setupSoil,
      setupLight,
    );
    const nextOffsetDays = rec.adjustedNextWaterDays === 0 ? (sp?.wateringDays ?? 7) : 1;

    const res = addPlant({
      speciesId: sp?.id ?? 'custom',
      customSpeciesName: sp ? undefined : identified.speciesName,
      nickname: finalNickname,
      roomSpot,
      potColor,
      currentSoil: setupSoil,
      currentLight: setupLight,
      wateringDays: sp?.wateringDays ?? 7,
      lastWateredAt: new Date(
        Date.now() - (setupSoil === 'dry' ? nextOffsetDays : 1) * 24 * 60 * 60 * 1000,
      ).toISOString(),
    });

    if (!res.ok && res.blockedByLimit) {
      triggerWarningHaptic();
      return;
    }

    triggerSuccessHaptic();
    showToast(interpolate(t.shelf.savedToast, { name: finalNickname }), '🌿', 'success');
    handleClose();
    setActiveTab('shelf');
  };

  const isIdentify = scanMode === 'identify';
  const diagSpecies = getSpeciesById(diagnosis?.identifiedSpeciesId);
  const identifiedSpecies =
    identified && identified.speciesId !== 'custom'
      ? getSpeciesById(identified.speciesId)
      : undefined;

  const activePetSpecies = isIdentify ? identifiedSpecies : diagSpecies;
  const petUnlocked = Boolean(
    activePetSpecies && (isPro || revealedPetSpeciesIds.includes(activePetSpecies.id)),
  );
  const petSafe = activePetSpecies
    ? activePetSpecies.petSafeCats && activePetSpecies.petSafeDogs
    : true;

  const isDark = step === 'camera' || step === 'loading_identify';
  const canShowLiveCamera =
    open &&
    step === 'camera' &&
    Boolean(permission?.granted) &&
    !cameraError &&
    Platform.OS !== 'web';

  const headerTitle =
    step === 'camera' || step === 'loading_identify'
      ? isIdentify
        ? t.scan.identifyTitle
        : t.scan.title
      : step === 'verify'
        ? t.scan.verifyTitle
        : isIdentify
          ? t.scan.identifyResultTitle
          : t.scan.resultTitle;

  return (
    <OverlayContainer visible={open} zIndex={140} animation="slide" onRequestClose={handleClose}>
      <View
        style={[
          styles.container,
          isDark ? styles.darkBg : styles.lightBg,
          { paddingTop: Math.max(insets.top, 12), paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            style={[styles.closeCircle, isDark && styles.closeCircleDark]}
            onPress={() => {
              if (step === 'verify') {
                setStep('camera');
              } else {
                handleClose();
              }
            }}
          >
            <Ionicons
              name={step === 'verify' ? 'arrow-back' : 'close'}
              size={20}
              color={isDark ? COLORS.white : COLORS.text}
            />
          </Pressable>
          <Text style={[styles.headerTitle, !isDark && { color: COLORS.text }]} numberOfLines={1}>
            {headerTitle}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        {/* STEP 1: EMBEDDED LIVE CAMERA STRICTLY INSIDE CENTER VIEWFINDER BOX */}
        {(step === 'camera' || step === 'loading_identify') && (
          <View style={styles.cameraWrap}>
            <View style={styles.frame}>
              {step === 'loading_identify' && photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.fullPreview} />
              ) : canShowLiveCamera ? (
                <CameraView
                  ref={cameraRef}
                  style={StyleSheet.absoluteFill}
                  facing="back"
                  onMountError={() => setCameraError(true)}
                />
              ) : !permission && Platform.OS !== 'web' ? (
                <ActivityIndicator size="large" color="#80FFB5" />
              ) : (
                <View style={styles.permCard}>
                  <View style={styles.permIconCircle}>
                    <Ionicons name="camera-outline" size={28} color="#B8E0C5" />
                  </View>
                  <Text style={styles.permTitle}>{t.scan.permissionTitle}</Text>
                  <Text style={styles.permBody}>{t.scan.permissionBody}</Text>
                  {Platform.OS !== 'web' && !cameraError && (
                    <Pressable style={styles.permBtn} onPress={() => void handleRequestPermission()}>
                      <Text style={styles.permBtnText}>
                        {permission && !permission.canAskAgain
                          ? t.scan.openSettingsBtn
                          : t.scan.enableCameraBtn}
                      </Text>
                    </Pressable>
                  )}
                  <Pressable style={styles.permGalleryBtn} onPress={() => void pickFromGallery()}>
                    <Ionicons name="images-outline" size={16} color={COLORS.white} />
                    <Text style={styles.permGalleryText}>{t.scan.gallery}</Text>
                  </Pressable>
                </View>
              )}

              {/* Subtle corner framing brackets inside viewfinder */}
              {(canShowLiveCamera || step === 'loading_identify') && (
                <>
                  <View style={[styles.corner, styles.cornerTL]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerTR]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerBL]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerBR]} pointerEvents="none" />
                </>
              )}

              {/* Scan beam overlay */}
              {(canShowLiveCamera || step === 'loading_identify') && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.beam,
                    {
                      transform: [
                        {
                          translateY: beamAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [-130, 130],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={['rgba(122,255,178,0)', '#80FFB5', 'rgba(122,255,178,0)']}
                    style={{ height: 3, width: '100%' }}
                  />
                </Animated.View>
              )}

              {(canShowLiveCamera || step === 'loading_identify') && (
                <View style={styles.hintPill} pointerEvents="none">
                  {step === 'loading_identify' ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color="#80FFB5" />
                      <Text style={styles.hintText}>{t.scan.identifying}</Text>
                    </View>
                  ) : (
                    <Text style={styles.hintText}>{t.scan.hint}</Text>
                  )}
                </View>
              )}
            </View>

            {step === 'camera' && (
              <View style={styles.controlsRow}>
                <Pressable style={styles.sideCtrl} onPress={() => void pickFromGallery()}>
                  <View style={styles.galleryBox}>
                    <Ionicons name="images-outline" size={22} color={COLORS.white} />
                  </View>
                  <Text style={styles.sideCtrlLabel}>{t.scan.gallery}</Text>
                </Pressable>

                <Pressable
                  style={[styles.shutterOuter, capturing && { opacity: 0.6 }]}
                  disabled={capturing}
                  onPress={() => void handleShutter()}
                >
                  <View style={styles.shutterInner}>
                    {capturing ? (
                      <ActivityIndicator color={COLORS.primaryDark} />
                    ) : (
                      <Ionicons name="camera" size={24} color={COLORS.primaryDark} />
                    )}
                  </View>
                </Pressable>

                <View style={styles.sideCtrl}>
                  <View style={styles.aiBadgeBox}>
                    <Text style={styles.aiTag}>{t.scan.aiTag}</Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {/* STEP 2 (DIAGNOSE MODE): MANDATORY 2-TAP VERIFICATION */}
        {step === 'verify' && !isIdentify && (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.verifyBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            <View style={styles.previewBox}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.previewImage} />
              ) : (
                <PlantIllustration archetype="monstera" potColor="#C86D51" size={112} isYellowing />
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

        {/* STEP 3A (IDENTIFY MODE from + button): SPECIES CARE GUIDE + FULL ADD-PLANT SETUP */}
        {step === 'result' && isIdentify && identified && (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.resultBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {/* Captured Photo + Live Pot Preview + Species Info */}
            <View style={styles.identifyHero}>
              <View style={styles.identifyMediaRow}>
                {photoUri && <Image source={{ uri: photoUri }} style={styles.capturedThumb} />}
                <View style={styles.potPreviewBox}>
                  <PlantIllustration
                    archetype={identifiedSpecies?.visualArchetype ?? 'upright_leaf'}
                    potColor={potColor}
                    bloomColor={identifiedSpecies?.bloomColor}
                    size={84}
                  />
                </View>
              </View>

              <View style={styles.sourcePill}>
                <Text style={styles.sourceText}>
                  {identified.source === 'gemini'
                    ? t.scan.identifySourceGemini
                    : t.scan.identifySourceLocal}
                </Text>
              </View>

              <Text style={styles.identifyName}>
                {identifiedSpecies ? identifiedSpecies.commonName[language] : identified.speciesName}
              </Text>
              {identifiedSpecies && (
                <Text style={styles.latinName}>{identifiedSpecies.botanicalName}</Text>
              )}

              <Pressable
                style={styles.changeSpeciesBtn}
                onPress={() => {
                  triggerLightHaptic();
                  resetAll();
                  closeScanModal();
                  openCatalogModal();
                }}
              >
                <Ionicons name="swap-horizontal" size={14} color={COLORS.primary} />
                <Text style={styles.changeSpeciesText}>{t.scan.wrongPlantBtn}</Text>
              </Pressable>
            </View>

            {/* Care Specs Grid: Watering, Light, Soil, Humidity */}
            <View style={styles.careGrid}>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel}>💧 {t.detail.waterFreq}</Text>
                <Text style={styles.cellValue}>
                  {interpolate(t.common.everyDays, { n: identifiedSpecies?.wateringDays ?? 7 })}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel}>☀️ {t.detail.light}</Text>
                <Text style={styles.cellValue}>
                  {t.options.light[identifiedSpecies?.idealLight ?? 'bright_indirect']}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel}>🪴 {t.detail.soil}</Text>
                <Text style={styles.cellValue}>
                  {t.options.soil[identifiedSpecies?.idealSoil ?? 'slightly_moist']}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel}>💨 {t.detail.humidity}</Text>
                <Text style={styles.cellValue}>
                  {t.options.humidity[identifiedSpecies?.humidity ?? 'medium']}
                </Text>
              </View>
            </View>

            {/* How to Care Card */}
            {identifiedSpecies && (
              <View style={styles.howToCareCard}>
                <Text style={styles.howToTitle}>🌱 {t.scan.howToCare}</Text>
                <Text style={styles.howToBody}>{identifiedSpecies.careTip[language]}</Text>
              </View>
            )}

            {/* Pet Safety respecting 1 Free rule */}
            {identifiedSpecies && (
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
                    const ok = revealPetSafety(identifiedSpecies.id);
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
                  <Text style={styles.petResultNote}>
                    {identifiedSpecies.toxicityNote[language]}
                  </Text>
                )}
              </Pressable>
            )}

            {/* Full Plant Setup Controls (Identical to normal Add Plant screen) */}
            <PlantSetupControls
              species={identifiedSpecies}
              nickname={nickname}
              onChangeNickname={setNickname}
              roomSpot={roomSpot}
              onChangeRoomSpot={setRoomSpot}
              potColor={potColor}
              onChangePotColor={setPotColor}
              soil={setupSoil}
              onChangeSoil={setSetupSoil}
              light={setupLight}
              onChangeLight={setSetupLight}
            />

            <Pressable style={styles.saveBtn} onPress={handleSaveIdentifiedToShelf}>
              <Text style={styles.saveBtnText}>🌿 {t.scan.saveToShelfCta}</Text>
            </Pressable>

            <Pressable style={styles.rescanBtn} onPress={resetAll}>
              <Text style={styles.rescanText}>{t.scan.retakeBtn}</Text>
            </Pressable>
          </ScrollView>
        )}

        {/* STEP 3B (DIAGNOSE MODE from Home banner): DISEASE REPORT + 3-STEP RESCUE */}
        {step === 'result' && !isIdentify && diagnosis && (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.resultBody}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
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
              onPress={handleSaveDiagnosisToShelf}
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
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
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
    flex: 1,
    textAlign: 'center',
    fontFamily: FONTS.serifBold,
    fontSize: 20,
    color: COLORS.white,
  },
  cameraWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 24,
  },
  frame: {
    flex: 1,
    width: '100%',
    maxHeight: '76%',
    borderRadius: 28,
    backgroundColor: '#192F22',
    borderWidth: 1.5,
    borderColor: '#2E533D',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullPreview: {
    width: '100%',
    height: '100%',
  },
  permCard: {
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  permIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  permTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 20,
    color: COLORS.white,
    textAlign: 'center',
  },
  permBody: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
  },
  permBtn: {
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 22,
    paddingVertical: 12,
    marginTop: 4,
  },
  permBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.white,
  },
  permGalleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  permGalleryText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13,
    color: COLORS.white,
  },
  corner: {
    position: 'absolute',
    width: 26,
    height: 26,
    borderColor: '#90E6B2',
  },
  cornerTL: {
    top: 18,
    left: 18,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 10,
  },
  cornerTR: {
    top: 18,
    right: 18,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 10,
  },
  cornerBL: {
    bottom: 18,
    left: 18,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 10,
  },
  cornerBR: {
    bottom: 18,
    right: 18,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 10,
  },
  beam: {
    position: 'absolute',
    left: 18,
    right: 18,
  },
  hintPill: {
    position: 'absolute',
    bottom: 18,
    backgroundColor: 'rgba(10,20,14,0.62)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  hintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.white,
  },
  controlsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  sideCtrl: {
    width: 72,
    alignItems: 'center',
    gap: 6,
  },
  galleryBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiBadgeBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(128,255,181,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(128,255,181,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideCtrlLabel: {
    fontFamily: FONTS.sansMedium,
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.82)',
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FAF8F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTag: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: '#A5F4C6',
  },
  verifyBody: {
    paddingHorizontal: 20,
    paddingBottom: 36,
    gap: 14,
  },
  previewBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 22,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: 150,
    height: 150,
    borderRadius: 18,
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
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  identifyHero: {
    backgroundColor: COLORS.cardCream,
    borderRadius: 24,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EBE2CE',
    gap: 6,
  },
  identifyMediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 4,
  },
  capturedThumb: {
    width: 86,
    height: 86,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  potPreviewBox: {
    width: 88,
    height: 88,
    borderRadius: 18,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identifyName: {
    fontFamily: FONTS.serifBold,
    fontSize: 22,
    color: COLORS.text,
    textAlign: 'center',
  },
  latinName: {
    fontFamily: FONTS.sans,
    fontSize: 12,
    fontStyle: 'italic',
    color: COLORS.textMuted,
  },
  changeSpeciesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 4,
  },
  changeSpeciesText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 12,
    color: COLORS.primary,
  },
  careGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  careCell: {
    width: '48.5%',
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
  howToCareCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 14,
    gap: 4,
  },
  howToTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.primaryDark,
  },
  howToBody: {
    fontFamily: FONTS.sans,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.text,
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
