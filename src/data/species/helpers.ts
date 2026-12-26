import type {
  Difficulty,
  LightLevel,
  LocalizedText,
  PlantCategory,
  PotColorHex,
  SoilCondition,
  Species,
  ToxicitySeverity,
  VisualArchetype,
} from '@/types/models';

export interface CompactSpecies {
  id: string;
  n: [string, string, string, string]; // [en, tr, es, de]
  b: string; // botanicalName
  a: VisualArchetype;
  p: PotColorHex;
  w: number; // wateringDays
  l: LightLevel;
  s: SoilCondition;
  d: Difficulty;
  h: 'low' | 'medium' | 'high';
  cats: boolean;
  dogs: boolean;
  tox: ToxicitySeverity;
  toxNote?: [string, string, string, string];
  tip: [string, string, string, string];
  bloom?: string;
  tags?: string[];
}

const DEFAULT_SAFE_NOTE: LocalizedText = {
  en: 'Non-toxic to both cats and dogs. Still keep soil and fertilizer out of reach.',
  tr: 'Hem kediler hem köpekler için toksik değildir. Yine de toprak ve gübreyi erişim dışında tutun.',
  es: 'No es tóxica para gatos ni perros. Mantén el sustrato y el fertilizante fuera de su alcance.',
  de: 'Für Katzen und Hunde ungiftig. Erde und Dünger dennoch außer Reichweite halten.',
};

const DEFAULT_MILD_NOTE: LocalizedText = {
  en: 'Mildly irritating if chewed; may cause mouth irritation, drooling, or mild stomach upset.',
  tr: 'Çiğnenirse hafif tahriş yapabilir; ağızda yanma, salya veya hafif mide rahatsızlığına yol açabilir.',
  es: 'Levemente irritante al masticarse; puede causar irritación bucal, babeo o malestar estomacal leve.',
  de: 'Beim Kauen leicht reizend; kann Mundreizung, Speichelfluss oder leichte Magenbeschwerden auslösen.',
};

const DEFAULT_MOD_NOTE: LocalizedText = {
  en: 'Toxic to pets if ingested. Can cause vomiting, drooling, or diarrhea. Place on a high shelf.',
  tr: 'Yutulduğunda evcil hayvanlar için toksiktir. Kusma, salya veya ishale neden olabilir; yüksek rafa koyun.',
  es: 'Tóxica para mascotas si se ingiere. Puede causar vómitos, babeo o diarrea. Colócala en un estante alto.',
  de: 'Bei Verzehr giftig für Haustiere. Kann Erbrechen, Speichelfluss oder Durchfall verursachen. Hoch stellen.',
};

const DEFAULT_SEV_NOTE: LocalizedText = {
  en: 'Severely toxic to pets! Keep completely out of homes with curious cats or dogs.',
  tr: 'Evcil hayvanlar için ciddi derecede toksiktir! Kedi veya köpek bulunan evlerde erişilemeyecek yerde tutun.',
  es: '¡Altamente tóxica para mascotas! Mantén completamente fuera del alcance de gatos y perros.',
  de: 'Stark giftig für Haustiere! Vollständig außerhalb der Reichweite von Katzen und Hunden halten.',
};

function defaultToxNote(tox: ToxicitySeverity): LocalizedText {
  if (tox === 'none') return DEFAULT_SAFE_NOTE;
  if (tox === 'mild') return DEFAULT_MILD_NOTE;
  if (tox === 'moderate') return DEFAULT_MOD_NOTE;
  return DEFAULT_SEV_NOTE;
}

export function buildCatalogList(category: PlantCategory, items: CompactSpecies[]): Species[] {
  return items.map((x) => ({
    id: x.id,
    category,
    commonName: { en: x.n[0], tr: x.n[1], es: x.n[2], de: x.n[3] },
    botanicalName: x.b,
    visualArchetype: x.a,
    defaultPotColor: x.p,
    bloomColor: x.bloom,
    wateringDays: x.w,
    idealLight: x.l,
    idealSoil: x.s,
    difficulty: x.d,
    humidity: x.h,
    petSafeCats: x.cats,
    petSafeDogs: x.dogs,
    toxicitySeverity: x.tox,
    toxicityNote: x.toxNote
      ? { en: x.toxNote[0], tr: x.toxNote[1], es: x.toxNote[2], de: x.toxNote[3] }
      : defaultToxNote(x.tox),
    careTip: { en: x.tip[0], tr: x.tip[1], es: x.tip[2], de: x.tip[3] },
    searchTags: [x.b.toLowerCase(), ...x.n.map((v) => v.toLowerCase()), ...(x.tags ?? [])],
  }));
}
