import type {
  AiCareProfile,
  Difficulty,
  LightLevel,
  LocalizedText,
  PlantCategory,
  ShelfPlant,
  SoilCondition,
  Species,
  VisualArchetype,
} from '@/types/models';
import { getSpeciesById } from '@/data/species';

export interface ResolvedPlantProfile {
  species?: Species;
  botanicalName?: string;
  category: PlantCategory;
  visualArchetype: VisualArchetype;
  bloomColor?: string;
  wateringDays: number;
  idealLight: LightLevel;
  idealSoil: SoilCondition;
  difficulty: Difficulty;
  humidity: 'low' | 'medium' | 'high';
  petSafeCats: boolean;
  petSafeDogs: boolean;
  toxicityNote?: LocalizedText;
  careTip?: LocalizedText;
  /** Unique key used to enforce 1-free pet toxicity check per distinct species/custom plant. */
  petCheckKey: string;
}

export function resolvePlantProfile(plant: ShelfPlant): ResolvedPlantProfile {
  const species = plant.speciesId !== 'custom' ? getSpeciesById(plant.speciesId) : undefined;
  const ai: AiCareProfile | undefined = plant.aiCareProfile;

  if (species) {
    return {
      species,
      botanicalName: species.botanicalName,
      category: species.category,
      visualArchetype: species.visualArchetype,
      bloomColor: species.bloomColor,
      wateringDays: plant.wateringDays,
      idealLight: species.idealLight,
      idealSoil: species.idealSoil,
      difficulty: species.difficulty,
      humidity: species.humidity,
      petSafeCats: species.petSafeCats,
      petSafeDogs: species.petSafeDogs,
      toxicityNote: species.toxicityNote,
      careTip: species.careTip,
      petCheckKey: species.id,
    };
  }

  return {
    botanicalName: ai?.botanicalName || plant.activeDiagnosis?.botanicalName,
    category: ai?.category ?? 'plant',
    visualArchetype: ai?.category === 'flower' ? 'orchid' : 'upright_leaf',
    wateringDays: ai?.wateringDays ?? plant.wateringDays,
    idealLight: ai?.idealLight ?? plant.currentLight,
    idealSoil: ai?.idealSoil ?? plant.currentSoil,
    difficulty: ai?.difficulty ?? 'moderate',
    humidity: ai?.humidity ?? 'medium',
    petSafeCats: ai?.petSafeCats ?? plant.activeDiagnosis?.petSafeCats ?? true,
    petSafeDogs: ai?.petSafeDogs ?? plant.activeDiagnosis?.petSafeDogs ?? true,
    toxicityNote: ai?.toxicityNote ?? plant.activeDiagnosis?.toxicityNote,
    careTip: ai?.careTip,
    petCheckKey: plant.id,
  };
}
