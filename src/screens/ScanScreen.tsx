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
  AiErrorCode,
  DiagnosisResult,
  IdentifyResult,
  LightLevel,
  PotColorHex,
  RoomSpotKey,
  SoilCondition,
} from '@/types/models';
import { diagnosePlantLeaf, identifyPlantSpecies } from '@/services/aiDoctor';
import { createThumbnailDataUri } from '@/services/imageCompress';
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

interface FeedbackOverlay {
  kind: 'rejected' | 'error';
  title: string;
  message: string;
  canRetry?: boolean;
  errorCode?: AiErrorCode;
}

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
  const [feedback, setFeedback] = useState<FeedbackOverlay | null>(null);

  // Diagnose flow state
  const [soil, setSoil] = useState<SoilCondition | null>(null);
  const [light, setLight] = useState<LightLevel | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [enableReminder, setEnableReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  // Identify + Setup flow state (mirrors normal Add Plant features)
  const [identified, setIdentified] = useState<IdentifyResult | null>(null);
  const [identifyPetKey, setIdentifyPetKey] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const [roomSpot, setRoomSpot] = useState<RoomSpotKey>('living_windowsill');
  const [potColor, setPotColor] = useState<PotColorHex>('#C86D51');
  const [setupSoil, setSetupSoil] = useState<SoilCondition>('slightly_moist');
  const [setupLight, setSetupLight] = useState<LightLevel>('bright_indirect');

  const beamAnim = useRef(new Animated.Value(0)).current;
  const requestAbortRef = useRef<AbortController | null>(null);
  const t = getDict(language);

  const cancelInFlightRequest = useCallback(() => {
    if (requestAbortRef.current) {
      requestAbortRef.current.abort();
      requestAbortRef.current = null;
    }
  }, []);

  const getErrorMessage = useCallback(
    (code: AiErrorCode): string => {
      switch (code) {
        case 'missing_proxy_url':
          return t.scan.errorMissingProxy;
        case 'missing_image':
          return t.scan.errorMissingImage;
        case 'network':
          return t.scan.errorNetwork;
        case 'timeout':
          return t.scan.errorTimeout;
        case 'rate_limited':
          return t.scan.errorRateLimited;
        case 'payload_too_large':
          return t.scan.errorTooLarge;
        case 'unauthorized':
          return t.scan.errorUnauthorized;
        case 'server_error':
          return t.scan.errorServer;
        case 'http':
          return t.scan.errorHttp;
        default:
          return t.scan.errorInvalid;
      }
    },
    [t.scan],
  );

  const resetAll = useCallback(() => {
    cancelInFlightRequest();
    setStep('camera');
    setPhotoUri(undefined);
    setPhotoBase64(undefined);
    setCapturing(false);
    setCameraError(false);
    setFeedback(null);
    setSoil(null);
    setLight(null);
    setAnalyzing(false);
    setDiagnosis(null);
    setIdentified(null);
    setIdentifyPetKey(null);
    setEnableReminder(true);
    setSaving(false);
    setNickname('');
    setRoomSpot('living_windowsill');
    setPotColor('#C86D51');
    setSetupSoil('slightly_moist');
    setSetupLight('bright_indirect');
  }, [cancelInFlightRequest]);

  const handleClose = useCallback(() => {
    autoPromptedRef.current = false;
    resetAll();
    closeScanModal();
  }, [resetAll, closeScanModal]);

  const runIdentifyForPhoto = useCallback(
    async (uri?: string, base64?: string) => {
      cancelInFlightRequest();
      const controller = new AbortController();
      requestAbortRef.current = controller;

      setFeedback(null);
      setStep('loading_identify');
      const activeLang = useAppStore.getState().language;
      const res = await identifyPlantSpecies({
        photoUri: uri,
        photoBase64: base64,
        language: activeLang,
        signal: controller.signal,
      });

      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
      }

      if (res.status === 'error' && res.errorCode === 'cancelled') {
        return;
      }

      if (res.status === 'rejected') {
        // Strict guardrail: do NOT deduct scan/pet quota or hallucinate a plant
        triggerWarningHaptic();
        setFeedback({
          kind: 'rejected',
          title: t.scan.notPlantTitle,
          message: res.rejectionReason || t.scan.notPlantFallback,
          canRetry: false,
        });
        setStep('camera');
        return;
      }

      if (res.status === 'error') {
        triggerWarningHaptic();
        setFeedback({
          kind: 'error',
          title: t.scan.errorTitle,
          message: getErrorMessage(res.errorCode),
          canRetry:
            res.errorCode !== 'missing_proxy_url' &&
            res.errorCode !== 'missing_image' &&
            res.errorCode !== 'payload_too_large',
          errorCode: res.errorCode,
        });
        setStep('camera');
        return;
      }

      const result = res.result;
      incrementAiScans();
      setIdentified(result);
      const sp = result.speciesId !== 'custom' ? getSpeciesById(result.speciesId) : undefined;
      setIdentifyPetKey(
        sp ? sp.id : `ai_${result.botanicalName || result.speciesName}_${Date.now().toString(36)}`,
      );
      const display = sp ? sp.commonName[activeLang] : result.speciesName;
      setNickname(display.split(' ')[0]);
      setPotColor(sp?.defaultPotColor ?? '#C86D51');
      setSetupSoil(sp?.idealSoil ?? result.careProfile?.idealSoil ?? 'slightly_moist');
      setSetupLight(sp?.idealLight ?? result.careProfile?.idealLight ?? 'bright_indirect');
      setStep('result');
      triggerSuccessHaptic();
    },
    [
      cancelInFlightRequest,
      getErrorMessage,
      incrementAiScans,
      t.scan.errorTitle,
      t.scan.notPlantFallback,
      t.scan.notPlantTitle,
    ],
  );

  const handlePhotoCaptured = useCallback(
    (uri: string, base64?: string | null) => {
      setPhotoUri(uri);
      setPhotoBase64(base64 ?? undefined);
      setFeedback(null);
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
      cancelInFlightRequest();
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
  }, [open, permission, requestPermission, cancelInFlightRequest]);

  useEffect(() => {
    return () => {
      cancelInFlightRequest();
    };
  }, [cancelInFlightRequest]);

  const handleRequestPermission = useCallback(async () => {
    triggerLightHaptic();
    if (permission && !permission.canAskAgain) {
      try {
        await Linking.openSettings();
      } catch (_err) {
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
        quality: 0.75,
        base64: Platform.OS === 'web',
      });
      if (pic?.uri) {
        handlePhotoCaptured(pic.uri, pic.base64);
      } else {
        showToast(t.scan.captureFailed, '📸', 'warning');
      }
    } catch (_err) {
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
      quality: 0.75,
      base64: Platform.OS === 'web',
    });
    if (!res.canceled && res.assets[0]?.uri) {
      handlePhotoCaptured(res.assets[0].uri, res.assets[0].base64);
    }
  }, [handlePhotoCaptured, showToast, t.scan.galleryDenied]);

  useEffect(() => {
    if (!open || (step !== 'camera' && step !== 'loading_identify') || feedback) return;
    beamAnim.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(beamAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(beamAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [open, step, feedback, beamAnim]);

  const runDiagnosis = async () => {
    if (!soil || !light || analyzing) return;
    cancelInFlightRequest();
    const controller = new AbortController();
    requestAbortRef.current = controller;

    triggerLightHaptic();
    setAnalyzing(true);
    setFeedback(null);
    try {
      const activeLang = useAppStore.getState().language;
      const res = await diagnosePlantLeaf({
        photoUri,
        photoBase64,
        preferredSpeciesId: presetSpeciesId,
        soil,
        light,
        language: activeLang,
        signal: controller.signal,
      });

      if (requestAbortRef.current === controller) {
        requestAbortRef.current = null;
      }

      if (res.status === 'error' && res.errorCode === 'cancelled') {
        return;
      }

      if (res.status === 'rejected') {
        // Strict guardrail: return to viewfinder box with clear message, no quota deducted
        triggerWarningHaptic();
        setFeedback({
          kind: 'rejected',
          title: t.scan.notPlantTitle,
          message: res.rejectionReason || t.scan.notPlantFallback,
          canRetry: false,
        });
        setStep('camera');
        return;
      }

      if (res.status === 'error') {
        triggerWarningHaptic();
        setFeedback({
          kind: 'error',
          title: t.scan.errorTitle,
          message: getErrorMessage(res.errorCode),
          canRetry:
            res.errorCode !== 'missing_proxy_url' &&
            res.errorCode !== 'missing_image' &&
            res.errorCode !== 'payload_too_large',
          errorCode: res.errorCode,
        });
        return;
      }

      incrementAiScans();
      setDiagnosis(res.result);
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
      const species = getSpeciesById(diagnosis.identifiedSpeciesId);
      const plantName = species
        ? species.commonName[language].split(' ')[0]
        : diagnosis.identifiedName.split(' ')[0];

      const thumbUri = await createThumbnailDataUri(photoUri ?? diagnosis.photoUri, photoBase64);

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
        photoUri: thumbUri,
        followUpDueAt: enableReminder
          ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
          : undefined,
        followUpDone: false,
        notificationId,
      };

      const res = addPlant({
        speciesId: species?.id ?? 'custom',
        customSpeciesName: species ? undefined : diagnosis.identifiedName,
        photoUri: thumbUri,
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

  const handleSaveIdentifiedToShelf = async () => {
    if (!identified || saving) return;
    const { isPro: currentPro, plants: currentPlants } = useAppStore.getState();
    if (!currentPro && currentPlants.length >= 3) {
      setPaywallGate('shelf_limit');
      triggerWarningHaptic();
      return;
    }

    setSaving(true);
    try {
      const sp = identified.speciesId !== 'custom' ? getSpeciesById(identified.speciesId) : undefined;
      const care = identified.careProfile;
      const displayName = sp ? sp.commonName[language] : identified.speciesName;
      const finalNickname = nickname.trim() || displayName.split(' ')[0];
      const profileForMatch = sp ?? care ?? {
        idealLight: 'bright_indirect' as LightLevel,
        idealSoil: 'slightly_moist' as SoilCondition,
        wateringDays: 7,
      };
      const rec = evaluatePlantMatch(profileForMatch, setupSoil, setupLight);
      const wateringDays = sp?.wateringDays ?? care?.wateringDays ?? 7;
      const nextOffsetDays = rec.adjustedNextWaterDays === 0 ? wateringDays : 1;
      const thumbUri = await createThumbnailDataUri(photoUri, photoBase64);

      let activeDiagnosis: DiagnosisResult | undefined;
      if (identified.hasIssue && identified.issueKey && identified.rescueSteps && identified.issueTitle) {
        let notificationId: string | undefined;
        if (enableReminder) {
          notificationId = await scheduleThreeDayFollowUp(
            finalNickname,
            t.detail.followUpTitle,
            t.scan.reminderToggleTitle,
          );
        }
        const petCats = sp?.petSafeCats ?? care?.petSafeCats ?? true;
        const petDogs = sp?.petSafeDogs ?? care?.petSafeDogs ?? true;
        activeDiagnosis = {
          id: `diag_id_${Date.now().toString(36)}`,
          source: 'proxy',
          photoUri: thumbUri,
          identifiedSpeciesId: sp?.id,
          identifiedName: displayName,
          botanicalName: sp?.botanicalName ?? identified.botanicalName,
          confidence: identified.confidence,
          issueKey: identified.issueKey,
          issueTitle: identified.issueTitle,
          urgency: identified.urgency ?? 'medium',
          summary: identified.healthSummary ?? identified.issueTitle,
          soilInput: setupSoil,
          lightInput: setupLight,
          petSafe: petCats && petDogs,
          petSafeCats: petCats,
          petSafeDogs: petDogs,
          toxicityNote: sp?.toxicityNote ?? care?.toxicityNote,
          rescueSteps: identified.rescueSteps,
          diagnosedAt: new Date().toISOString(),
          followUpDueAt: enableReminder
            ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
            : undefined,
          followUpDone: false,
          notificationId,
        };
      }

      const res = addPlant({
        speciesId: sp?.id ?? 'custom',
        customSpeciesName: sp ? undefined : identified.speciesName,
        aiCareProfile: sp ? undefined : care,
        photoUri: thumbUri,
        nickname: finalNickname,
        roomSpot,
        potColor,
        currentSoil: setupSoil,
        currentLight: setupLight,
        wateringDays,
        lastWateredAt: new Date(
          Date.now() - (setupSoil === 'dry' ? nextOffsetDays : 1) * 24 * 60 * 60 * 1000,
        ).toISOString(),
        activeDiagnosis,
      });

      if (!res.ok && res.blockedByLimit) {
        triggerWarningHaptic();
        return;
      }

      triggerSuccessHaptic();
      showToast(interpolate(t.shelf.savedToast, { name: finalNickname }), '🌿', 'success');
      handleClose();
      setActiveTab('shelf');
    } finally {
      setSaving(false);
    }
  };

  const isIdentify = scanMode === 'identify';
  const diagSpecies = getSpeciesById(diagnosis?.identifiedSpeciesId);
  const identifiedSpecies =
    identified && identified.speciesId !== 'custom'
      ? getSpeciesById(identified.speciesId)
      : undefined;
  const activeCare = identifiedSpecies ?? identified?.careProfile;

  // Unique pet safety tracking key (prevents custom AI species sharing 'custom')
  const diagPetKey = diagSpecies?.id ?? (diagnosis ? `diag_${diagnosis.id}` : null);
  const activePetKey = isIdentify ? identifyPetKey : diagPetKey;
  const petUnlocked = Boolean(
    activePetKey && (isPro || revealedPetSpeciesIds.includes(activePetKey)),
  );
  const activePetCats = isIdentify
    ? (identifiedSpecies?.petSafeCats ?? identified?.careProfile?.petSafeCats ?? true)
    : (diagSpecies?.petSafeCats ?? diagnosis?.petSafeCats ?? true);
  const activePetDogs = isIdentify
    ? (identifiedSpecies?.petSafeDogs ?? identified?.careProfile?.petSafeDogs ?? true)
    : (diagSpecies?.petSafeDogs ?? diagnosis?.petSafeDogs ?? true);
  const activePetNote = isIdentify
    ? (identifiedSpecies?.toxicityNote[language] ?? identified?.careProfile?.toxicityNote[language] ?? '')
    : (diagSpecies?.toxicityNote[language] ?? diagnosis?.toxicityNote?.[language] ?? '');
  const petSafe = activePetCats && activePetDogs;

  const isDark = step === 'camera' || step === 'loading_identify';
  const canShowLiveCamera =
    open &&
    step === 'camera' &&
    !feedback &&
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

  const handleOpenCatalogFromError = () => {
    resetAll();
    closeScanModal();
    openCatalogModal();
  };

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
                setFeedback(null);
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
          <Text
            style={[styles.headerTitle, !isDark && { color: COLORS.text }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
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
              ) : feedback ? (
                <>
                  {photoUri && (
                    <Image
                      source={{ uri: photoUri }}
                      style={[styles.fullPreview, { opacity: 0.25 }]}
                    />
                  )}
                  <View style={styles.feedbackOverlay}>
                    <View
                      style={[
                        styles.feedbackIconCircle,
                        feedback.kind === 'rejected'
                          ? { backgroundColor: COLORS.amberSoft }
                          : { backgroundColor: COLORS.dangerSoft },
                      ]}
                    >
                      <Ionicons
                        name={feedback.kind === 'rejected' ? 'ban-outline' : 'cloud-offline-outline'}
                        size={30}
                        color={feedback.kind === 'rejected' ? COLORS.amber : COLORS.danger}
                      />
                    </View>
                    <Text style={styles.feedbackTitle}>{feedback.title}</Text>
                    <Text style={styles.feedbackBody}>{feedback.message}</Text>

                    <View style={styles.feedbackBtns}>
                      {feedback.canRetry && photoUri && (
                        <Pressable
                          style={styles.feedbackPrimaryBtn}
                          onPress={() => {
                            triggerLightHaptic();
                            if (isIdentify) {
                              void runIdentifyForPhoto(photoUri, photoBase64);
                            } else {
                              setFeedback(null);
                              setStep('verify');
                            }
                          }}
                        >
                          <Ionicons name="refresh" size={16} color={COLORS.white} />
                          <Text style={styles.feedbackPrimaryText}>{t.scan.retryBtn}</Text>
                        </Pressable>
                      )}

                      <Pressable
                        style={feedback.canRetry ? styles.feedbackSecondaryBtn : styles.feedbackPrimaryBtn}
                        onPress={() => {
                          triggerLightHaptic();
                          setFeedback(null);
                          setPhotoUri(undefined);
                          setPhotoBase64(undefined);
                        }}
                      >
                        <Ionicons name="camera-outline" size={16} color={COLORS.white} />
                        <Text style={styles.feedbackPrimaryText}>{t.scan.retakeBtn}</Text>
                      </Pressable>

                      <Pressable
                        style={styles.feedbackSecondaryBtn}
                        onPress={() => void pickFromGallery()}
                      >
                        <Ionicons name="images-outline" size={16} color={COLORS.white} />
                        <Text style={styles.feedbackSecondaryText}>{t.scan.gallery}</Text>
                      </Pressable>

                      {feedback.kind === 'error' && feedback.errorCode === 'missing_proxy_url' && isIdentify && (
                        <Pressable
                          style={styles.feedbackLinkBtn}
                          onPress={handleOpenCatalogFromError}
                        >
                          <Text style={styles.feedbackLinkText}>{t.scan.pickCatalogBtn} →</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                </>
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
              {(canShowLiveCamera || step === 'loading_identify') && !feedback && (
                <>
                  <View style={[styles.corner, styles.cornerTL]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerTR]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerBL]} pointerEvents="none" />
                  <View style={[styles.corner, styles.cornerBR]} pointerEvents="none" />
                </>
              )}

              {/* Scan beam overlay */}
              {(canShowLiveCamera || step === 'loading_identify') && !feedback && (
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

              {(canShowLiveCamera || step === 'loading_identify') && !feedback && (
                <View style={styles.hintPill} pointerEvents="none">
                  {step === 'loading_identify' ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color="#80FFB5" />
                      <Text style={styles.hintText} numberOfLines={1}>
                        {t.scan.identifying}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.hintText} numberOfLines={1}>
                      {t.scan.hint}
                    </Text>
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
                  <Text style={styles.sideCtrlLabel} numberOfLines={1}>
                    {t.scan.gallery}
                  </Text>
                </Pressable>

                <Pressable
                  style={[styles.shutterOuter, capturing && { opacity: 0.6 }]}
                  disabled={capturing}
                  onPress={() => {
                    if (feedback) {
                      setFeedback(null);
                      setPhotoUri(undefined);
                      setPhotoBase64(undefined);
                      return;
                    }
                    void handleShutter();
                  }}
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

            {feedback && (
              <View style={styles.inlineErrorCard}>
                <View style={styles.inlineErrorHead}>
                  <Ionicons name="cloud-offline-outline" size={18} color={COLORS.danger} />
                  <Text style={styles.inlineErrorTitle}>{feedback.title}</Text>
                </View>
                <Text style={styles.inlineErrorBody}>{feedback.message}</Text>
                <View style={styles.inlineErrorActions}>
                  <Pressable
                    style={styles.inlineErrorBtn}
                    onPress={() => {
                      setFeedback(null);
                      setPhotoUri(undefined);
                      setPhotoBase64(undefined);
                      setStep('camera');
                    }}
                  >
                    <Text style={styles.inlineErrorBtnText}>{t.scan.retakeBtn}</Text>
                  </Pressable>
                </View>
              </View>
            )}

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
                  <Text style={[styles.analyzeText, { flexShrink: 1 }]} numberOfLines={2}>
                    {t.scan.analyzing}
                  </Text>
                </View>
              ) : (
                <Text style={styles.analyzeText}>
                  🩺 {feedback?.canRetry ? t.scan.retryBtn : t.scan.analyzeCta}
                </Text>
              )}
            </Pressable>
          </ScrollView>
        )}

        {/* STEP 3A (IDENTIFY MODE): AI SPECIES CARE GUIDE + FULL ADD-PLANT SETUP */}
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
                    archetype={
                      identifiedSpecies?.visualArchetype ??
                      (identified.category === 'flower' ? 'orchid' : 'upright_leaf')
                    }
                    potColor={potColor}
                    bloomColor={identifiedSpecies?.bloomColor}
                    size={84}
                  />
                </View>
              </View>

              <View style={styles.badgeRowCenter}>
                <View style={styles.sourcePill}>
                  <Text style={styles.sourceText}>{t.scan.identifySourceGemini}</Text>
                </View>
                <View style={styles.categoryPill}>
                  <Text style={styles.categoryText}>
                    {(identifiedSpecies?.category ?? identified.category) === 'flower'
                      ? `🌸 ${t.scan.categoryFlower}`
                      : `🌿 ${t.scan.categoryPlant}`}
                  </Text>
                </View>
              </View>

              <Text style={styles.identifyName}>
                {identifiedSpecies ? identifiedSpecies.commonName[language] : identified.speciesName}
              </Text>
              {(identifiedSpecies?.botanicalName || identified.botanicalName) && (
                <Text style={styles.latinName}>
                  {identifiedSpecies?.botanicalName ?? identified.botanicalName}
                </Text>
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
                <Text style={styles.cellLabel} numberOfLines={1}>
                  💧 {t.detail.waterFreq}
                </Text>
                <Text style={styles.cellValue}>
                  {interpolate(t.common.everyDays, { n: activeCare?.wateringDays ?? 7 })}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  ☀️ {t.detail.light}
                </Text>
                <Text style={styles.cellValue}>
                  {t.options.light[activeCare?.idealLight ?? 'bright_indirect']}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  🪴 {t.detail.soil}
                </Text>
                <Text style={styles.cellValue}>
                  {t.options.soil[activeCare?.idealSoil ?? 'slightly_moist']}
                </Text>
              </View>
              <View style={styles.careCell}>
                <Text style={styles.cellLabel} numberOfLines={1}>
                  💨 {t.detail.humidity}
                </Text>
                <Text style={styles.cellValue}>
                  {t.options.humidity[activeCare?.humidity ?? 'medium']}
                </Text>
              </View>
            </View>

            {/* How to Care Card */}
            {Boolean(activeCare?.careTip[language]) && (
              <View style={styles.howToCareCard}>
                <Text style={styles.howToTitle}>🌱 {t.scan.howToCare}</Text>
                <Text style={styles.howToBody}>{activeCare?.careTip[language]}</Text>
              </View>
            )}

            {/* Health Check Result Card (Disease / Pest / Healthy) */}
            {identified.hasIssue && identified.issueTitle ? (
              <View style={styles.healthIssueCard}>
                <View style={styles.badgeRow}>
                  <View style={styles.healthIssuePill}>
                    <Ionicons name="medkit-outline" size={12} color={COLORS.danger} />
                    <Text style={styles.healthIssuePillText}>
                      {t.scan.healthCheckTitle} · {t.scan.healthIssueBadge}
                    </Text>
                  </View>
                  {identified.urgency && (
                    <View
                      style={[
                        styles.urgencyPill,
                        {
                          backgroundColor:
                            identified.urgency === 'high'
                              ? COLORS.dangerSoft
                              : identified.urgency === 'medium'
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
                              identified.urgency === 'high'
                                ? COLORS.danger
                                : identified.urgency === 'medium'
                                  ? '#A16207'
                                  : COLORS.primaryDark,
                          },
                        ]}
                      >
                        {t.scan.urgencyLabel}:{' '}
                        {identified.urgency === 'high'
                          ? t.scan.urgencyHigh
                          : identified.urgency === 'medium'
                            ? t.scan.urgencyMedium
                            : t.scan.urgencyLow}
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.healthIssueTitle}>{identified.issueTitle[language]}</Text>
                {Boolean(identified.healthSummary?.[language]) && (
                  <Text style={styles.resultSummary}>{identified.healthSummary?.[language]}</Text>
                )}

                {identified.rescueSteps && identified.rescueSteps.length > 0 && (
                  <View style={styles.identifyRescueList}>
                    {identified.rescueSteps.map((rs, idx) => {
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
                )}

                <View style={styles.reminderInlineRow}>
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
              </View>
            ) : (
              <View style={styles.healthOkCard}>
                <View style={styles.healthOkHead}>
                  <Ionicons name="checkmark-circle" size={19} color={COLORS.primary} />
                  <Text style={styles.healthOkTitle}>
                    {t.scan.healthCheckTitle}: {t.scan.healthHealthyTitle}
                  </Text>
                </View>
                <Text style={styles.healthOkBody}>
                  {identified.healthSummary?.[language] || t.scan.healthHealthySub}
                </Text>
              </View>
            )}

            {/* Pet Safety respecting 1 Free rule */}
            {activePetKey && (
              <Pressable
                style={[
                  styles.petResultCard,
                  petUnlocked &&
                    (petSafe
                      ? { backgroundColor: COLORS.primarySoft }
                      : { backgroundColor: COLORS.dangerSoft }),
                ]}
                onPress={() => {
                  if (!petUnlocked && activePetKey) {
                    const ok = revealPetSafety(activePetKey);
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
                {petUnlocked && Boolean(activePetNote) && (
                  <Text style={styles.petResultNote}>{activePetNote}</Text>
                )}
              </Pressable>
            )}

            {/* Full Plant Setup Controls (Identical to normal Add Plant screen, with live AI profile) */}
            <PlantSetupControls
              species={identifiedSpecies}
              aiProfile={identified.careProfile}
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

            <Pressable
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              disabled={saving}
              onPress={() => void handleSaveIdentifiedToShelf()}
            >
              <Text style={styles.saveBtnText}>
                {saving ? t.scan.saving : `🌿 ${t.scan.saveToShelfCta}`}
              </Text>
            </Pressable>

            <Pressable style={styles.rescanBtn} onPress={resetAll}>
              <Text style={styles.rescanText}>{t.scan.retakeBtn}</Text>
            </Pressable>
          </ScrollView>
        )}

        {/* STEP 3B (DIAGNOSE MODE): DISEASE REPORT + 3-STEP RESCUE */}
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
                  <Text style={styles.sourceText}>{t.scan.sourceGemini}</Text>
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

            {activePetKey && (
              <Pressable
                style={[
                  styles.petResultCard,
                  petUnlocked &&
                    (petSafe
                      ? { backgroundColor: COLORS.primarySoft }
                      : { backgroundColor: COLORS.dangerSoft }),
                ]}
                onPress={() => {
                  if (!petUnlocked && activePetKey) {
                    const ok = revealPetSafety(activePetKey);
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
                {petUnlocked && Boolean(activePetNote) && (
                  <Text style={styles.petResultNote}>{activePetNote}</Text>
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
    flexShrink: 0,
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
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  feedbackOverlay: {
    paddingHorizontal: 22,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  feedbackIconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  feedbackTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 21,
    color: COLORS.white,
    textAlign: 'center',
  },
  feedbackBody: {
    fontFamily: FONTS.sans,
    fontSize: 13.5,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    maxWidth: 290,
  },
  feedbackBtns: {
    width: '100%',
    gap: 10,
    marginTop: 8,
    alignItems: 'center',
  },
  feedbackPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.terracotta,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 22,
    paddingVertical: 12,
    minWidth: 200,
  },
  feedbackPrimaryText: {
    fontFamily: FONTS.sansBold,
    fontSize: 14,
    color: COLORS.white,
  },
  feedbackSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 22,
    paddingVertical: 11,
    minWidth: 200,
  },
  feedbackSecondaryText: {
    fontFamily: FONTS.sansSemi,
    fontSize: 13.5,
    color: COLORS.white,
  },
  feedbackLinkBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  feedbackLinkText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: '#A5F4C6',
    textDecorationLine: 'underline',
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
    maxWidth: '88%',
    backgroundColor: 'rgba(10,20,14,0.62)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  hintText: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12.5,
    color: COLORS.white,
    textAlign: 'center',
  },
  controlsRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  sideCtrl: {
    width: 78,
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
  inlineErrorCard: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EBC2BC',
    padding: 14,
    gap: 6,
  },
  inlineErrorHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineErrorTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.danger,
    flex: 1,
  },
  inlineErrorBody: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.text,
  },
  inlineErrorActions: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    marginTop: 4,
  },
  inlineErrorBtn: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#E2B3AD',
  },
  inlineErrorBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 12,
    color: COLORS.danger,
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
    paddingHorizontal: 14,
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
    paddingHorizontal: 18,
    alignItems: 'center',
    marginTop: 12,
  },
  analyzeText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15,
    color: COLORS.white,
    textAlign: 'center',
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
  badgeRowCenter: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  categoryPill: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.textSecondary,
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
    textAlign: 'center',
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
    flexShrink: 1,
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
  healthIssueCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#EBC2BC',
    gap: 10,
  },
  healthIssuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  healthIssuePillText: {
    fontFamily: FONTS.sansBold,
    fontSize: 11,
    color: COLORS.danger,
  },
  healthIssueTitle: {
    fontFamily: FONTS.serifBold,
    fontSize: 19,
    color: COLORS.text,
  },
  identifyRescueList: {
    gap: 10,
    paddingTop: 2,
  },
  reminderInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  healthOkCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#CBE0D1',
    padding: 14,
    gap: 4,
  },
  healthOkHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  healthOkTitle: {
    fontFamily: FONTS.sansBold,
    fontSize: 13.5,
    color: COLORS.primaryDark,
    flex: 1,
  },
  healthOkBody: {
    fontFamily: FONTS.sans,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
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
    flexShrink: 0,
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
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  unlockStepsText: {
    fontFamily: FONTS.sansBold,
    fontSize: 13,
    color: '#8A540E',
    textAlign: 'center',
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
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  saveBtnText: {
    fontFamily: FONTS.sansBold,
    fontSize: 15.5,
    color: COLORS.white,
    textAlign: 'center',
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
