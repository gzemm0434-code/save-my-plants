import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  DiagnosisResult,
  GateReason,
  Language,
  PlanId,
  ShelfPlant,
  TabId,
  ToastMessage,
} from '@/types/models';
import { createSeedShelf } from '@/data/seedShelf';
import { makeId } from '@/utils/careMath';
import { appStorage } from './storage';

export const FREE_SHELF_LIMIT = 3;
export const FREE_PET_CHECKS_LIMIT = 1;

interface AppState {
  // Persisted domain state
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
  scanPresetSpeciesId: string | undefined;
  catalogModalOpen: boolean;
  setupSpeciesId: string | null;
  setupCustomName: string | null;
  paywallGate: GateReason | null;
  languageSheetOpen: boolean;
  checkoutOpen: boolean;
  selectedPlanForCheckout: PlanId;
  toast: ToastMessage | null;

  // Actions
  setLanguage: (lang: Language) => void;
  setActiveTab: (tab: TabId) => void;
  setSelectedPlantId: (id: string | null) => void;
  setAddSheetOpen: (open: boolean) => void;
  openScanModal: (presetSpeciesId?: string) => void;
  closeScanModal: () => void;
  openCatalogModal: () => void;
  closeCatalogModal: () => void;
  openPlantSetup: (speciesId: string, customName?: string) => void;
  closePlantSetup: () => void;
  setPaywallGate: (reason: GateReason | null) => void;
  setLanguageSheetOpen: (open: boolean) => void;
  openCheckout: (plan: PlanId, withTrial: boolean) => void;
  closeCheckout: () => void;
  showToast: (message: string, emoji?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  // Shelf & Care actions
  addPlant: (plant: Omit<ShelfPlant, 'id' | 'addedAt' | 'wateringLog'> & { activeDiagnosis?: DiagnosisResult }) => {
    ok: boolean;
    blockedByLimit?: boolean;
    plantId?: string;
  };
  removePlant: (id: string) => void;
  markWateredToday: (id: string) => void;
  toggleRescueStep: (plantId: string, stepId: string) => void;
  completeFollowUpCheck: (plantId: string) => void;
  incrementAiScans: () => void;

  // Freemium & Pet Mode actions
  canRevealPetSafety: (speciesId: string) => boolean;
  revealPetSafety: (speciesId: string) => boolean;
  togglePetMode: () => boolean;
  activatePro: (plan: PlanId, trial: boolean) => void;
  setDevPro: (enabled: boolean) => void;
  resetPetChecks: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      plants: createSeedShelf(),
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
      scanPresetSpeciesId: undefined,
      catalogModalOpen: false,
      setupSpeciesId: null,
      setupCustomName: null,
      paywallGate: null,
      languageSheetOpen: false,
      checkoutOpen: false,
      selectedPlanForCheckout: 'yearly',
      toast: null,

      setLanguage: (language) => set({ language, languageSheetOpen: false }),
      setActiveTab: (activeTab) => set({ activeTab }),
      setSelectedPlantId: (selectedPlantId) => set({ selectedPlantId }),
      setAddSheetOpen: (addSheetOpen) => set({ addSheetOpen }),
      openScanModal: (presetSpeciesId) =>
        set({ addSheetOpen: false, scanModalOpen: true, scanPresetSpeciesId: presetSpeciesId }),
      closeScanModal: () => set({ scanModalOpen: false, scanPresetSpeciesId: undefined }),
      openCatalogModal: () => set({ addSheetOpen: false, catalogModalOpen: true }),
      closeCatalogModal: () => set({ catalogModalOpen: false }),
      openPlantSetup: (speciesId, customName) =>
        set({
          catalogModalOpen: false,
          setupSpeciesId: speciesId,
          setupCustomName: customName ?? null,
        }),
      closePlantSetup: () => set({ setupSpeciesId: null, setupCustomName: null }),
      setPaywallGate: (paywallGate) => set({ paywallGate }),
      setLanguageSheetOpen: (languageSheetOpen) => set({ languageSheetOpen }),
      openCheckout: (plan, trial) =>
        set({ checkoutOpen: true, selectedPlanForCheckout: plan, trialActive: trial }),
      closeCheckout: () => set({ checkoutOpen: false }),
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
          wateringLog: [{ id: makeId('log'), wateredAt: payload.lastWateredAt, soilAtTime: payload.currentSoil }],
        };
        set({ plants: [...state.plants, newPlant] });
        return { ok: true, plantId: id };
      },

      removePlant: (id) =>
        set((s) => ({
          plants: s.plants.filter((p) => p.id !== id),
          selectedPlantId: s.selectedPlantId === id ? null : s.selectedPlantId,
        })),

      markWateredToday: (id) => {
        const now = new Date().toISOString();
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
        // Full Shelf Pet Mode is strictly PRO per freemium spec
        set({ paywallGate: s.petChecksUsed >= FREE_PET_CHECKS_LIMIT ? 'pet_limit' : 'pet_mode' });
        return false;
      },

      activatePro: (plan, trial) =>
        set({
          isPro: true,
          activePlan: plan,
          trialActive: trial,
          checkoutOpen: false,
          paywallGate: null,
        }),

      setDevPro: (enabled) =>
        set({
          isPro: enabled,
          activePlan: enabled ? 'yearly' : null,
          trialActive: false,
          petModeEnabled: enabled ? get().petModeEnabled : false,
        }),

      resetPetChecks: () => set({ petChecksUsed: 0, revealedPetSpeciesIds: [] }),
    }),
    {
      name: 'save-my-plants-store-v1',
      storage: createJSONStorage(() => appStorage),
      partialize: (state) => ({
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
