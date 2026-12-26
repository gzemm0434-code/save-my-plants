import type { ShelfPlant } from '@/types/models';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function daysSince(isoDate: string, now = Date.now()): number {
  const t = new Date(isoDate).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now - t) / MS_PER_DAY));
}

export function isSameDay(isoA: string, isoB = new Date().toISOString()): boolean {
  const a = new Date(isoA);
  const b = new Date(isoB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export interface WateringStatus {
  daysUntilNext: number;
  isOverdue: boolean;
  isDueToday: boolean;
  wateredToday: boolean;
  healthState: 'healthy' | 'thirsty' | 'overdue' | 'recovering';
}

export function getWateringStatus(plant: ShelfPlant, now = Date.now()): WateringStatus {
  const wateredToday = isSameDay(plant.lastWateredAt, new Date(now).toISOString());
  const elapsed = daysSince(plant.lastWateredAt, now);
  const daysUntilNext = plant.wateringDays - elapsed;
  const isOverdue = !wateredToday && daysUntilNext < 0;
  const isDueToday = !wateredToday && daysUntilNext === 0;
  const hasActiveRescue =
    !!plant.activeDiagnosis &&
    (plant.activeDiagnosis.rescueSteps.some((s) => !s.completed) ||
      (!!plant.activeDiagnosis.followUpDueAt && !plant.activeDiagnosis.followUpDone));

  let healthState: WateringStatus['healthState'] = 'healthy';
  if (isOverdue) healthState = 'overdue';
  else if (isDueToday || daysUntilNext <= 1) healthState = 'thirsty';
  else if (hasActiveRescue) healthState = 'recovering';

  return { daysUntilNext, isOverdue, isDueToday, wateredToday, healthState };
}

export function getCareSummary(plants: ShelfPlant[], now = Date.now()) {
  const activeCheckups = plants.filter(
    (p) => p.activeDiagnosis?.followUpDueAt && !p.activeDiagnosis.followUpDone,
  );
  const wateredTodayCount = plants.filter((p) => isSameDay(p.lastWateredAt, new Date(now).toISOString())).length;
  const overdueOrDuePlants = plants.filter((p) => {
    const s = getWateringStatus(p, now);
    return s.isOverdue || s.isDueToday;
  });
  const totalTasksToday = plants.length + activeCheckups.length;
  const doneTasksToday = wateredTodayCount;

  return {
    activeCheckups,
    wateredTodayCount,
    overdueOrDuePlants,
    overdueCount: overdueOrDuePlants.length + activeCheckups.length,
    totalTasksToday,
    doneTasksToday,
    progressRatio: totalTasksToday === 0 ? 0 : Math.min(1, doneTasksToday / totalTasksToday),
  };
}

export function formatShortDate(isoDate: string, lang: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const localeMap: Record<string, string> = {
    en: 'en-US',
    tr: 'tr-TR',
    es: 'es-ES',
    de: 'de-DE',
  };
  return date.toLocaleDateString(localeMap[lang] ?? 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
