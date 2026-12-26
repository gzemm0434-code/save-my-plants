import type { PlantCategory, Species } from '@/types/models';
import { PLANTS_50 } from './plants';
import { FLOWERS_50 } from './flowers';

export const ALL_SPECIES: Species[] = [...PLANTS_50, ...FLOWERS_50];

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(
  ALL_SPECIES.map((s) => [s.id, s]),
);

export function getSpeciesById(id?: string): Species | undefined {
  if (!id) return undefined;
  return SPECIES_BY_ID[id];
}

export function getSpeciesCountByCategory(): { all: number; plant: number; flower: number } {
  return {
    all: ALL_SPECIES.length,
    plant: PLANTS_50.length,
    flower: FLOWERS_50.length,
  };
}

export function filterSpecies(category: 'all' | PlantCategory): Species[] {
  if (category === 'all') return ALL_SPECIES;
  return category === 'plant' ? PLANTS_50 : FLOWERS_50;
}

export { PLANTS_50, FLOWERS_50 };
