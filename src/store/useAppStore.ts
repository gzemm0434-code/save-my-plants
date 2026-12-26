import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  DiagnosisResult,
  GateReason,
  Language,
  PlanId,
  PotColorHex,
  ScanMode,
  ShelfPlant,
  TabId,
  ToastMessage,
} from '@/types/models';
import { isSameDay, makeId } from '@/utils/careMath';
import { appStorage } from './storage';

export const FREE_SHELF_LIMIT = 3;
export const FREE_PET_CHECKS_LIMIT = 1;

interface AppState {
  // Persisted domain state
  hasCompletedOnboarding: boolean;
  plants: ShelfPlant[];
  language: Language;
  petModeEnabled: boolean;
  isPro: boolean;
  activePlan: PlanId | null;
  trialActive: boolean;
  petChecksUsed: number;
  revealedPetSpeciesIds: string[];
  aiScansUsed: number;

  // Ephemeral UI state
  activeTab: TabId;
  selectedPlantId: string | null;
  addSheetOpen: boolean;
  scanModalOpen: boolean;
  scanMode: ScanMode;
  scanPresetSpeciesId: string | undefined;
  catalogModalOpen: boolean;
  setupSpeciesId: string | null;
  setupCustomName: string | null;
  paywallGate: GateReason | null;
  languageSheetOpen: boolean;
  toast: ToastMessage | null;

  // Actions
  completeOnboarding: () => void;
  setLanguage: (lang: Language) => void;
  setActiveTab: (tab: TabId) => void;
  setSelectedPlantId: (id: string | null) => void;
  setAddSheetOpen: (open: boolean) => void;
  openScanModal: (mode?: ScanMode, presetSpeciesId?: string) => void;
  closeScanModal: () => void;
  openCatalogModal: () => void;
  closeCatalogModal: () => void;
  openPlantSetup: (speciesId: string, customName?: string) => void;
  closePlantSetup: () => void;
  setPaywallGate: (reason: GateReason | null) => void;
  setLanguageSheetOpen: (open: boolean) => void;
  showToast: (message: string, emoji?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  // Shelf & Care actions
  addPlant: (plant: Omit<ShelfPlant, 'id' | 'addedAt' | 'wateringLog'> & { activeDiagnosis?: DiagnosisResult }) => {
    ok: boolean;
    blockedByLimit?: boolean;
    plantId?: string;
  };
  removePlant: (id: string) => void;
  updatePlantPotColor: (id: string, potColor: PotColorHex) => void;
  markWateredToday: (id: string) => boolean;
  toggleRescueStep: (plantId: string, stepId: string) => void;
  completeFollowUpCheck: (plantId: string) => void;
  incrementAiScans: () => void;

  // Freemium & Pet Mode actions
  canRevealPetSafety: (speciesId: string) => boolean;
  revealPetSafety: (speciesId: string) => boolean;
  togglePetMode: () => boolean;
  setProStatus: (enabled: boolean, plan?: PlanId | null, trial?: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hasCompletedOnboarding: false,
      plants: [],
      language: 'en',
      petModeEnabled: false,
      isPro: false,
      activePlan: null,
      trialActive: false,
      petChecksUsed: 0,
      revealedPetSpeciesIds: [],
      aiScansUsed: 0,

      activeTab: 'shelf',
      selectedPlantId: null,
      addSheetOpen: false,
      scanModalOpen: false,
      scanMode: 'diagnose',
      scanPresetSpeciesId: undefined,
      catalogModalOpen: false,
      setupSpeciesId: null,
      setupCustomName: null,
      paywallGate: null,
      languageSheetOpen: false,
      toast: null,

      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      setLanguage: (language) => set({ language, languageSheetOpen: false }),
      setActiveTab: (activeTab) => set({ activeTab }),
      setSelectedPlantId: (selectedPlantId) => set({ selectedPlantId }),
      setAddSheetOpen: (addSheetOpen) => set({ addSheetOpen }),
      openScanModal: (mode = 'diagnose', presetSpeciesId) =>
        set({
          addSheetOpen: false,
          scanModalOpen: true,
          scanMode: mode,
          scanPresetSpeciesId: presetSpeciesId,
        }),
      closeScanModal: () => set({ scanModalOpen: false, scanPresetSpeciesId: undefined }),
      openCatalogModal: () => set({ addSheetOpen: false, catalogModalOpen: true }),
      closeCatalogModal: () => set({ catalogModalOpen: false }),
      openPlantSetup: (speciesId, customName) =>
        set({
          catalogModalOpen: false,
          scanModalOpen: false,
          setupSpeciesId: speciesId,
          setupCustomName: customName ?? null,
        }),
      closePlantSetup: () => set({ setupSpeciesId: null, setupCustomName: null }),
      setPaywallGate: (paywallGate) => set({ paywallGate }),
      setLanguageSheetOpen: (languageSheetOpen) => set({ languageSheetOpen }),
      showToast: (message, emoji, tone = 'default') =>
        set({ toast: { id: makeId('toast'), message, emoji, tone } }),
      dismissToast: () => set({ toast: null }),

      addPlant: (payload) => {
        const state = get();
        if (!state.isPro && state.plants.length >= FREE_SHELF_LIMIT) {
          set({ paywallGate: 'shelf_limit' });
          return { ok: false, blockedByLimit: true };
        }
        const id = makeId('plant');
        const now = new Date().toISOString();
        const newPlant: ShelfPlant = {
          ...payload,
          id,
          addedAt: now,
          wateringLog: [
            { id: makeId('log'), wateredAt: payload.lastWateredAt, soilAtTime: payload.currentSoil },
          ],
        };
        set({ plants: [...state.plants, newPlant], hasCompletedOnboarding: true });
        return { ok: true, plantId: id };
      },

      removePlant: (id) =>
        set((s) => ({
          plants: s.plants.filter((p) => p.id !== id),
          selectedPlantId: s.selectedPlantId === id ? null : s.selectedPlantId,
        })),

      updatePlantPotColor: (id, potColor) =>
        set((s) => ({
          plants: s.plants.map((p) => (p.id === id ? { ...p, potColor } : p)),
        })),

      markWateredToday: (id) => {
        const state = get();
        const target = state.plants.find((p) => p.id === id);
        if (!target) return false;
        const now = new Date().toISOString();
        if (isSameDay(target.lastWateredAt, now)) {
          return false;
        }
        set((s) => ({
          plants: s.plants.map((p) =>
            p.id !== id
              ? p
              : {
                  ...p,
                  currentSoil: 'slightly_moist',
                  lastWateredAt: now,
                  wateringLog: [
                    { id: makeId('log'), wateredAt: now, soilAtTime: 'slightly_moist' as const },
                    ...p.wateringLog,
                  ].slice(0, 20),
                },
          ),
        }));
        return true;
      },

      toggleRescueStep: (plantId, stepId) =>
        set((s) => ({
          plants: s.plants.map((p) => {
            if (p.id !== plantId || !p.activeDiagnosis) return p;
            return {
              ...p,
              activeDiagnosis: {
                ...p.activeDiagnosis,
                rescueSteps: p.activeDiagnosis.rescueSteps.map((step) =>
                  step.id === stepId ? { ...step, completed: !step.completed } : step,
                ),
              },
            };
          }),
        })),

      completeFollowUpCheck: (plantId) =>
        set((s) => ({
          plants: s.plants.map((p) =>
            p.id !== plantId || !p.activeDiagnosis
              ? p
              : {
                  ...p,
                  activeDiagnosis: {
                    ...p.activeDiagnosis,
                    followUpDone: true,
                  },
                },
          ),
        })),

      incrementAiScans: () => set((s) => ({ aiScansUsed: s.aiScansUsed + 1 })),

      canRevealPetSafety: (speciesId) => {
        const s = get();
        if (s.isPro) return true;
        if (s.revealedPetSpeciesIds.includes(speciesId)) return true;
        return s.petChecksUsed < FREE_PET_CHECKS_LIMIT;
      },

      revealPetSafety: (speciesId) => {
        const s = get();
        if (s.isPro || s.revealedPetSpeciesIds.includes(speciesId)) {
          return true;
        }
        if (s.petChecksUsed >= FREE_PET_CHECKS_LIMIT) {
          set({ paywallGate: 'pet_limit' });
          return false;
        }
        set({
          petChecksUsed: s.petChecksUsed + 1,
          revealedPetSpeciesIds: [...s.revealedPetSpeciesIds, speciesId],
        });
        return true;
      },

      togglePetMode: () => {
        const s = get();
        if (s.petModeEnabled) {
          set({ petModeEnabled: false });
          return true;
        }
        if (s.isPro) {
          set({ petModeEnabled: true });
          return true;
        }
        set({ paywallGate: s.petChecksUsed >= FREE_PET_CHECKS_LIMIT ? 'pet_limit' : 'pet_mode' });
        return false;
      },

      setProStatus: (enabled, plan = null, trial = false) =>
        set((s) => ({
          isPro: enabled,
          activePlan: enabled ? (plan ?? s.activePlan ?? 'yearly') : null,
          trialActive: enabled ? trial : false,
          petModeEnabled: enabled ? s.petModeEnabled : false,
          paywallGate: enabled ? null : s.paywallGate,
        })),
    }),
    {
      name: 'save-my-plants-store-v2',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        plants: state.plants,
        language: state.language,
        petModeEnabled: state.petModeEnabled,
        isPro: state.isPro,
        activePlan: state.activePlan,
        trialActive: state.trialActive,
        petChecksUsed: state.petChecksUsed,
        revealedPetSpeciesIds: state.revealedPetSpeciesIds,
        aiScansUsed: state.aiScansUsed,
      }),
    },
  ),
);
