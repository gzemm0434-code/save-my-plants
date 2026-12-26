import type {
  AiCareProfile,
  AiErrorCode,
  DiagnoseResponse,
  Difficulty,
  IdentifyResponse,
  IssueKey,
  Language,
  LightLevel,
  LocalizedText,
  PlantCategory,
  RescueStep,
  Severity,
  SoilCondition,
} from '@/types/models';
import { ALL_SPECIES } from '@/data/species';
import { makeId } from '@/utils/careMath';
import { normalizeForSearch } from '@/utils/search';
import { compressImageForProxy } from './imageCompress';

const MIN_PLANT_CONFIDENCE = 0.55;
const REQUEST_TIMEOUT_MS = 25000;

const VALID_ISSUES: IssueKey[] = [
  'overwatering',
  'underwatering',
  'sunburn',
  'fungal_spot',
  'spider_mites',
  'low_light_stress',
  'nutrient_deficiency',
];

const VALID_LIGHTS: LightLevel[] = ['low', 'bright_indirect', 'direct_sun'];
const VALID_SOILS: SoilCondition[] = ['dry', 'slightly_moist', 'wet'];
const VALID_DIFFICULTIES: Difficulty[] = ['easy', 'moderate', 'expert'];
const VALID_HUMIDITIES: Array<'low' | 'medium' | 'high'> = ['low', 'medium', 'high'];
const VALID_SEVERITIES: Severity[] = ['low', 'medium', 'high'];
const VALID_CATEGORIES: PlantCategory[] = ['plant', 'flower'];

const DEFAULT_REJECTION_REASON: LocalizedText = {
  en: 'No clear plant detected. Please point the camera at a plant, flower, or leaf in good light and try again.',
  tr: 'Net bir bitki algılanamadı. Lütfen iyi ışıkta bir bitki, çiçek veya yaprağı çekip tekrar deneyin.',
  es: 'No se detectó una planta clara. Enfoca una planta, flor u hoja con buena luz e inténtalo de nuevo.',
  de: 'Keine deutliche Pflanze erkannt. Bitte fotografiere eine Pflanze, Blume oder ein Blatt bei gutem Licht.',
};

interface IssueFallback {
  issueTitle: LocalizedText;
  urgency: Severity;
  summary: LocalizedText;
  steps: Array<{ title: LocalizedText; detail: LocalizedText }>;
}

const ISSUE_FALLBACKS: Record<IssueKey, IssueFallback> = {
  overwatering: {
    issueTitle: {
      en: 'Overwatering / Root Rot Risk',
      tr: 'Aşırı Sulama / Kök Çürümesi Riski',
      es: 'Exceso de Riego / Pudrición',
      de: 'Überwässerung / Wurzelfäule-Risiko',
    },
    urgency: 'high',
    summary: {
      en: 'Excess moisture is suffocating the roots. Pause watering right away and improve drainage.',
      tr: 'Fazla nem köklerin havasız kalmasına neden oluyor. Sulamayı hemen durdurun ve drenajı artırın.',
      es: 'El exceso de humedad ahoga las raíces. Pausa el riego y mejora el drenaje.',
      de: 'Zu viel Nässe erstickt die Wurzeln. Sofort nicht mehr gießen und Drainage prüfen.',
    },
    steps: [
      {
        title: { en: 'Stop watering & drain saucer', tr: 'Sulamayı durdur ve tabağı boşalt', es: 'Detén el riego y drena el plato', de: 'Gießen stoppen & Wasser abgießen' },
        detail: { en: 'Empty standing water so roots can breathe.', tr: 'Köklerin nefes alması için biriken suyu boşaltın.', es: 'Vacía el agua estancada para airear las raíces.', de: 'Stehendes Wasser leeren, damit die Wurzeln atmen können.' },
      },
      {
        title: { en: 'Inspect roots & trim rot', tr: 'Kökleri kontrol edip çürükleri temizle', es: 'Revisa raíces y recorta lo dañado', de: 'Wurzeln prüfen & faule Stellen kürzen' },
        detail: { en: 'Trim mushy brown roots with clean shears and refresh airy mix.', tr: 'Yumuşak kahverengi kökleri temiz makasla kesip havadar toprak kullanın.', es: 'Corta raíces blandas con tijeras limpias y renueva el sustrato.', de: 'Matschige braune Wurzeln sauber abschneiden und frische Erde nutzen.' },
      },
      {
        title: { en: 'Place in bright indirect light', tr: 'Aydınlık dolaylı ışık alan yere al', es: 'Ubica en luz indirecta brillante', de: 'An helles indirektes Licht stellen' },
        detail: { en: 'Wait until the top 5 cm feels dry before watering lightly again.', tr: 'Üst 5 cm kuruyana kadar tekrar sulamayın.', es: 'Espera a que sequen 5 cm antes de regar.', de: 'Erst gießen, wenn die oberen 5 cm trocken sind.' },
      },
    ],
  },
  underwatering: {
    issueTitle: {
      en: 'Underwatering / Dehydration',
      tr: 'Susuzluk / Kuruma Stresi',
      es: 'Falta de Agua / Deshidratación',
      de: 'Wassermangel / Austrocknung',
    },
    urgency: 'medium',
    summary: {
      en: 'Dry soil and drooping foliage indicate thirst. Rehydrate deeply and gently.',
      tr: 'Kuru toprak ve sarkık yapraklar susuzluğu gösteriyor. Derin ve dengeli sulayın.',
      es: 'La tierra seca y caída indican sed. Hidrata de forma profunda y suave.',
      de: 'Trockene Erde und hängende Blätter zeigen Durst. Gründlich wässern.',
    },
    steps: [
      {
        title: { en: 'Bottom-soak for 20 minutes', tr: '20 dakika alttan sulama yap', es: 'Remoja desde abajo 20 minutos', de: '20 Minuten von unten wässern' },
        detail: { en: 'Let dry compacted soil absorb lukewarm water evenly.', tr: 'Kuru toprağın ılık suyu dipten eşit emmesini sağlayın.', es: 'Deja que la tierra seca absorba agua tibia.', de: 'Trockene Erde gleichmäßig mit lauwarmem Wasser vollsaugen lassen.' },
      },
      {
        title: { en: 'Drain excess & avoid harsh sun', tr: 'Fazla suyu süz ve sert güneşten koru', es: 'Escurre bien y evita sol fuerte', de: 'Gut abtropfen & Prallsonne meiden' },
        detail: { en: 'Allow water to drip out before placing back on your shelf.', tr: 'Suyu süzüldükten sonra rafına geri koyun.', es: 'Deja escurrir antes de devolverla al estante.', de: 'Vor dem Zurückstellen vollständig abtropfen lassen.' },
      },
      {
        title: { en: 'Follow a steady schedule', tr: 'Düzenli sulama takvimi uygula', es: 'Sigue una rutina constante', de: 'Regelmäßigen Gießrhythmus halten' },
        detail: { en: 'Check soil weight every few days in the Care tab.', tr: 'Birkaç günde bir Bakım sekmesinden kontrol edin.', es: 'Revisa el sustrato en la pestaña Cuidado.', de: 'Erde regelmäßig im Pflege-Tab prüfen.' },
      },
    ],
  },
  sunburn: {
    issueTitle: {
      en: 'Sunburn / Leaf Scorch',
      tr: 'Güneş Yanığı / Yaprak Kavrulması',
      es: 'Quemadura Solar',
      de: 'Sonnenbrand / Blattverbrennung',
    },
    urgency: 'medium',
    summary: {
      en: 'Harsh direct sunlight or dry heat scorched the leaf margins.',
      tr: 'Sert doğrudan güneş veya kuru sıcak yaprak kenarlarını kavurdu.',
      es: 'El sol directo intenso quemó los bordes foliares.',
      de: 'Starke direkte Sonne hat die Blattränder verbrannt.',
    },
    steps: [
      {
        title: { en: 'Move out of direct noon sun', tr: 'Doğrudan öğle güneşinden uzaklaştır', es: 'Aleja del sol directo', de: 'Aus direkter Mittagssonne rücken' },
        detail: { en: 'Filter harsh light behind a sheer curtain.', tr: 'Işığı tül perde ile yumuşatın.', es: 'Filtra la luz con una cortina fina.', de: 'Mit einem dünnen Vorhang schattieren.' },
      },
      {
        title: { en: 'Water with room-temp water', tr: 'Oda sıcaklığında suyla sula', es: 'Riega con agua tibia reposada', de: 'Mit abgestandenem Wasser gießen' },
        detail: { en: 'Hydrate evenly if the potting mix feels dry.', tr: 'Toprak kuruysa dengeli sulayın.', es: 'Hidrata bien si la tierra está seca.', de: 'Bei trockener Erde gründlich gießen.' },
      },
      {
        title: { en: 'Trim only crispy dead tips', tr: 'Yalnızca kurumuş uçları kes', es: 'Recorta solo puntas secas', de: 'Nur trockene Spitzen kürzen' },
        detail: { en: 'Keep healthy green leaf tissue intact.', tr: 'Sağlıklı yeşil dokuyu koruyun.', es: 'Deja intacto el tejido verde sano.', de: 'Gesundes grünes Gewebe stehen lassen.' },
      },
    ],
  },
  fungal_spot: {
    issueTitle: {
      en: 'Fungal Leaf Spot',
      tr: 'Mantar Kaynaklı Yaprak Lekesi',
      es: 'Mancha Fúngica Foliar',
      de: 'Pilzbedingter Blattfleck',
    },
    urgency: 'medium',
    summary: {
      en: 'Standing leaf moisture and poor airflow triggered fungal spotting.',
      tr: 'Yaprakta kalan nem ve yetersiz hava akımı mantar lekelerine yol açtı.',
      es: 'La humedad en las hojas y poca ventilación causaron manchas.',
      de: 'Nasse Blätter und stehende Luft haben Pilzflecken ausgelöst.',
    },
    steps: [
      {
        title: { en: 'Remove spotted leaves', tr: 'Lekeli yaprakları temizle', es: 'Retira hojas con manchas', de: 'Befallene Blätter entfernen' },
        detail: { en: 'Use sanitized shears and discard separately.', tr: 'Temiz makasla kesip ayrı çöpe atın.', es: 'Usa tijeras limpias y desecha aparte.', de: 'Mit sauberer Schere abschneiden und entsorgen.' },
      },
      {
        title: { en: 'Keep leaves dry & ventilate', tr: 'Yaprakları kuru tut ve havalandır', es: 'Mantén hojas secas y ventila', de: 'Blätter trocken halten & lüften' },
        detail: { en: 'Stop misting and water soil directly in the morning.', tr: 'Fısfıslamayı bırakın, sabah doğrudan toprağı sulayın.', es: 'No pulverices y riega directo a la tierra.', de: 'Nicht besprühen und morgens direkt gießen.' },
      },
      {
        title: { en: 'Recheck in 3 days', tr: '3 gün sonra tekrar kontrol et', es: 'Revisa de nuevo en 3 días', de: 'Nach 3 Tagen erneut prüfen' },
        detail: { en: 'Apply diluted neem oil if new spots appear.', tr: 'Yeni leke çıkarsa seyreltilmiş neem yağı uygulayın.', es: 'Usa aceite de neem diluido si avanza.', de: 'Bei neuen Flecken verdünntes Neemöl nutzen.' },
      },
    ],
  },
  spider_mites: {
    issueTitle: {
      en: 'Spider Mites / Pests',
      tr: 'Örümcek Akarı / Zararlı Tespiti',
      es: 'Araña Roja / Plagas',
      de: 'Spinnmilben / Schädlinge',
    },
    urgency: 'high',
    summary: {
      en: 'Fine webbing and speckles point to sap-sucking pests. Isolate quickly.',
      tr: 'İnce ağlar ve benekler zararlılara işaret ediyor. Hemen diğer bitkilerden ayırın.',
      es: 'Telarañas finas y puntos señalan plagas. Aísla la planta pronto.',
      de: 'Feine Netze deuten auf Schädlinge hin. Sofort isolieren.',
    },
    steps: [
      {
        title: { en: 'Isolate from other plants', tr: 'Diğer bitkilerden hemen ayır', es: 'Aísla de otras plantas', de: 'Sofort von anderen Pflanzen trennen' },
        detail: { en: 'Keep separated for 2 weeks to prevent spread.', tr: 'Yayılımı önlemek için 2 hafta ayrı tutun.', es: 'Sepárala 2 semanas para evitar contagio.', de: 'Zwei Wochen getrennt aufstellen.' },
      },
      {
        title: { en: 'Rinse & wipe leaf undersides', tr: 'Yaprak altlarını yıka ve sil', es: 'Enjuaga y limpia el envés', de: 'Blattunterseiten abbrausen & wischen' },
        detail: { en: 'Use lukewarm water and mild soap or diluted neem oil.', tr: 'Ilık su ve seyreltilmiş doğal sabun veya neem yağı kullanın.', es: 'Usa agua tibia y jabón potásico o neem.', de: 'Lauwarm abbrausen und mit Neemöl abwischen.' },
      },
      {
        title: { en: 'Repeat treatment in 3 days', tr: '3 gün sonra işlemi tekrarla', es: 'Repite en 3 días', de: 'Nach 3 Tagen wiederholen' },
        detail: { en: 'Breaks the hatching egg cycle effectively.', tr: 'Yumurta döngüsünü kalıcı olarak kırar.', es: 'Corta eficazmente el ciclo de huevos.', de: 'Unterbricht den Schädlingszyklus sicher.' },
      },
    ],
  },
  low_light_stress: {
    issueTitle: {
      en: 'Low Light Stress',
      tr: 'Yetersiz Işık Stresi',
      es: 'Estrés por Poca Luz',
      de: 'Lichtmangel-Stress',
    },
    urgency: 'low',
    summary: {
      en: 'Slow or stretched growth indicates insufficient light.',
      tr: 'Yavaş veya cılız uzama yetersiz ışığı gösteriyor.',
      es: 'El crecimiento alargado indica poca luz.',
      de: 'Langes dünnes Wachstum zeigt Lichtmangel an.',
    },
    steps: [
      {
        title: { en: 'Move closer to a window', tr: 'Pencereye daha yakın al', es: 'Acerca a una ventana', de: 'Näher ans Fenster stellen' },
        detail: { en: 'Increase light gradually over 5 days.', tr: 'Işığı 5 güne yayarak kademeli artırın.', es: 'Aumenta la luz poco a poco en 5 días.', de: 'Helligkeit langsam über 5 Tage steigern.' },
      },
      {
        title: { en: 'Wipe dust & rotate pot', tr: 'Yaprak tozunu sil ve saksıyı çevir', es: 'Limpia polvo y gira maceta', de: 'Blätter abwischen & Topf drehen' },
        detail: { en: 'Clean leaves absorb noticeably more light.', tr: 'Temiz yapraklar daha fazla ışık emer.', es: 'Las hojas limpias absorben más luz.', de: 'Saubere Blätter nehmen mehr Licht auf.' },
      },
      {
        title: { en: 'Water slightly less often', tr: 'Sulamayı biraz azalt', es: 'Riega un poco menos', de: 'Etwas seltener gießen' },
        detail: { en: 'Soil dries more slowly in lower light.', tr: 'Az ışıkta toprak daha geç kurur.', es: 'La tierra tarda más en secar sin luz.', de: 'Erde trocknet im Schatten langsamer.' },
      },
    ],
  },
  nutrient_deficiency: {
    issueTitle: {
      en: 'Nutrient Deficiency',
      tr: 'Besin Eksikliği',
      es: 'Deficiencia de Nutrientes',
      de: 'Nährstoffmangel',
    },
    urgency: 'low',
    summary: {
      en: 'Pale yellowing leaves with green veins suggest depleted soil nutrients.',
      tr: 'Yeşil damarlı soluk sarı yapraklar toprakta besin eksildiğini gösteriyor.',
      es: 'Hojas pálidas con nervios verdes indican falta de nutrientes.',
      de: 'Blasse gelbe Blätter mit grünen Adern deuten auf Nährstoffmangel hin.',
    },
    steps: [
      {
        title: { en: 'Apply gentle balanced fertilizer', tr: 'Hafif dengeli sıvı besin ver', es: 'Aplica abono equilibrado suave', de: 'Mildes Flüssigdünger-Wasser geben' },
        detail: { en: 'Use half-strength houseplant feed during active growth.', tr: 'Büyüme döneminde yarı doz bitki besini uygulayın.', es: 'Usa media dosis en época de crecimiento.', de: 'In der Wachstumsphase halb dosiert düngen.' },
      },
      {
        title: { en: 'Flush mineral buildup gently', tr: 'Topraktaki tuz birikimini yıka', es: 'Enjuaga sales acumuladas', de: 'Salzablagerungen vorsichtig ausspülen' },
        detail: { en: 'Let clear lukewarm water run freely through drainage holes.', tr: 'Drenaj deliklerinden ılık su akıtarak toprağı tazeleyin.', es: 'Deja correr agua tibia por el drenaje.', de: 'Mit lauwarmem Wasser durchspülen.' },
      },
      {
        title: { en: 'Top-dress fresh organic mix', tr: 'Üst toprağı taze karışımla yenile', es: 'Renueva la capa superior de sustrato', de: 'Oberste Erde frisch auffüllen' },
        detail: { en: 'Adds trace minerals without disturbing delicate roots.', tr: 'Kökleri yormadan yeni mineraller ekler.', es: 'Aporta minerales sin dañar raíces.', de: 'Führt Spurenelemente schonend hinzu.' },
      },
    ],
  },
};

export interface DiagnoseRequest {
  photoBase64?: string;
  photoUri?: string;
  mimeType?: string;
  preferredSpeciesId?: string;
  soil: SoilCondition;
  light: LightLevel;
  language: Language;
  signal?: AbortSignal;
}

export interface IdentifyRequest {
  photoBase64?: string;
  photoUri?: string;
  mimeType?: string;
  language: Language;
  signal?: AbortSignal;
}

function getProxyUrl(): string | undefined {
  const raw = process.env.EXPO_PUBLIC_AI_PROXY_URL?.trim();
  if (!raw) return undefined;
  if (!raw.startsWith('https://') && !raw.startsWith('http://')) {
    return undefined;
  }
  return raw.replace(/\/+$/, '');
}

function buildLocalizedText(text: string, activeLang: Language, fallback?: LocalizedText): LocalizedText {
  const clean = text.trim();
  return {
    en: activeLang === 'en' ? clean : fallback?.en || clean,
    tr: activeLang === 'tr' ? clean : fallback?.tr || clean,
    es: activeLang === 'es' ? clean : fallback?.es || clean,
    de: activeLang === 'de' ? clean : fallback?.de || clean,
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function matchSpeciesInCatalog(botanicalName?: string, commonName?: string) {
  const botQ = botanicalName ? normalizeForSearch(botanicalName) : '';
  const comQ = commonName ? normalizeForSearch(commonName) : '';

  if (botQ.length >= 4) {
    const exactBot = ALL_SPECIES.find((s) => {
      const sb = normalizeForSearch(s.botanicalName);
      return sb === botQ || sb.startsWith(`${botQ} `) || botQ.startsWith(`${sb} `);
    });
    if (exactBot) return exactBot;
    return undefined;
  }

  if (comQ.length >= 3) {
    return ALL_SPECIES.find(
      (s) =>
        normalizeForSearch(s.id) === comQ ||
        Object.values(s.commonName).some((n) => normalizeForSearch(n) === comQ) ||
        s.searchTags.some((tag) => normalizeForSearch(tag) === comQ),
    );
  }

  return undefined;
}

function isUnclearPayload(parsed: Record<string, unknown>, confidence: number): boolean {
  if (parsed.status === 'UNCLEAR') return true;
  if (parsed.isPlant === false) return true;
  if (confidence < MIN_PLANT_CONFIDENCE) return true;
  return false;
}

export function parseIdentifyPayload(payload: unknown, language: Language): IdentifyResponse {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 'error', errorCode: 'invalid_response' };
  }
  const parsed = payload as Record<string, unknown>;
  if (parsed.status !== 'UNCLEAR' && typeof parsed.isPlant !== 'boolean') {
    return { status: 'error', errorCode: 'invalid_response' };
  }

  const rawConf =
    typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
      ? parsed.confidence
      : 0.7;
  const confidence = clamp(rawConf, 0, 1);

  if (isUnclearPayload(parsed, confidence)) {
    const reason =
      typeof parsed.rejectionReason === 'string' && parsed.rejectionReason.trim().length > 0
        ? parsed.rejectionReason.trim()
        : DEFAULT_REJECTION_REASON[language];
    return { status: 'rejected', rejectionReason: reason, confidence };
  }

  const commonName = typeof parsed.commonName === 'string' ? parsed.commonName.trim() : '';
  const botanicalName = typeof parsed.botanicalName === 'string' ? parsed.botanicalName.trim() : '';
  if (!commonName && !botanicalName) {
    return { status: 'error', errorCode: 'invalid_response' };
  }

  const category: PlantCategory =
    typeof parsed.category === 'string' && VALID_CATEGORIES.includes(parsed.category as PlantCategory)
      ? (parsed.category as PlantCategory)
      : 'plant';
  const wateringDaysRaw =
    typeof parsed.wateringDays === 'number' && Number.isFinite(parsed.wateringDays)
      ? Math.round(parsed.wateringDays)
      : 7;
  const wateringDays = clamp(wateringDaysRaw, 1, 60);
  const idealLight: LightLevel =
    typeof parsed.idealLight === 'string' && VALID_LIGHTS.includes(parsed.idealLight as LightLevel)
      ? (parsed.idealLight as LightLevel)
      : 'bright_indirect';
  const idealSoil: SoilCondition =
    typeof parsed.idealSoil === 'string' && VALID_SOILS.includes(parsed.idealSoil as SoilCondition)
      ? (parsed.idealSoil as SoilCondition)
      : 'slightly_moist';
  const difficulty: Difficulty =
    typeof parsed.difficulty === 'string' && VALID_DIFFICULTIES.includes(parsed.difficulty as Difficulty)
      ? (parsed.difficulty as Difficulty)
      : 'moderate';
  const humidity: 'low' | 'medium' | 'high' =
    typeof parsed.humidity === 'string' && VALID_HUMIDITIES.includes(parsed.humidity as 'low' | 'medium' | 'high')
      ? (parsed.humidity as 'low' | 'medium' | 'high')
      : 'medium';
  const petSafeFallback = typeof parsed.petSafe === 'boolean' ? parsed.petSafe : true;
  const petSafeCats = typeof parsed.petSafeCats === 'boolean' ? parsed.petSafeCats : petSafeFallback;
  const petSafeDogs = typeof parsed.petSafeDogs === 'boolean' ? parsed.petSafeDogs : petSafeFallback;
  const toxicityNoteText = typeof parsed.toxicityNote === 'string' ? parsed.toxicityNote.trim() : '';
  const careTipText = typeof parsed.careTip === 'string' ? parsed.careTip.trim() : '';

  const matched = matchSpeciesInCatalog(botanicalName, commonName);
  const careProfile: AiCareProfile = matched
    ? {
        category: matched.category,
        botanicalName: matched.botanicalName,
        wateringDays: matched.wateringDays,
        idealLight: matched.idealLight,
        idealSoil: matched.idealSoil,
        difficulty: matched.difficulty,
        humidity: matched.humidity,
        petSafeCats: matched.petSafeCats,
        petSafeDogs: matched.petSafeDogs,
        toxicityNote: matched.toxicityNote,
        careTip: matched.careTip,
      }
    : {
        category,
        botanicalName: botanicalName || commonName,
        wateringDays,
        idealLight,
        idealSoil,
        difficulty,
        humidity,
        petSafeCats,
        petSafeDogs,
        toxicityNote: buildLocalizedText(toxicityNoteText, language),
        careTip: buildLocalizedText(careTipText, language),
      };

  const hasIssue = parsed.hasIssue === true;
  const issueKey: IssueKey | undefined =
    hasIssue &&
    typeof parsed.issueKey === 'string' &&
    VALID_ISSUES.includes(parsed.issueKey as IssueKey)
      ? (parsed.issueKey as IssueKey)
      : hasIssue
        ? 'overwatering'
        : undefined;
  const issueFallback = issueKey ? ISSUE_FALLBACKS[issueKey] : undefined;
  const issueTitleStr =
    hasIssue && typeof parsed.issueTitle === 'string' && parsed.issueTitle.trim().length > 0
      ? parsed.issueTitle.trim()
      : issueFallback?.issueTitle[language];
  const urgency: Severity | undefined = hasIssue
    ? typeof parsed.urgency === 'string' && VALID_SEVERITIES.includes(parsed.urgency as Severity)
      ? (parsed.urgency as Severity)
      : issueFallback?.urgency ?? 'medium'
    : 'low';
  const healthSummaryStr =
    typeof parsed.healthSummary === 'string' && parsed.healthSummary.trim().length > 0
      ? parsed.healthSummary.trim()
      : issueFallback?.summary[language];
  const rawSteps = Array.isArray(parsed.rescueSteps) ? parsed.rescueSteps : [];
  const rescueSteps: RescueStep[] | undefined =
    hasIssue && issueFallback
      ? [0, 1, 2].map((idx) => {
          const item = rawSteps[idx] as { title?: unknown; detail?: unknown } | undefined;
          const fbStep = issueFallback.steps[idx];
          const titleStr =
            typeof item?.title === 'string' && item.title.trim().length > 0
              ? item.title.trim()
              : fbStep.title[language];
          const detailStr =
            typeof item?.detail === 'string' && item.detail.trim().length > 0
              ? item.detail.trim()
              : fbStep.detail[language];
          return {
            id: `step_${idx + 1}`,
            title: buildLocalizedText(titleStr, language, fbStep.title),
            detail: buildLocalizedText(detailStr, language, fbStep.detail),
            completed: false,
          };
        })
      : undefined;

  return {
    status: 'ok',
    result: {
      speciesId: matched?.id ?? 'custom',
      speciesName: matched ? matched.commonName[language] : commonName || botanicalName,
      botanicalName: matched?.botanicalName ?? (botanicalName || undefined),
      category: matched?.category ?? category,
      source: 'proxy',
      confidence,
      careProfile,
      hasIssue,
      issueKey,
      issueTitle:
        hasIssue && issueTitleStr
          ? buildLocalizedText(issueTitleStr, language, issueFallback?.issueTitle)
          : undefined,
      urgency,
      healthSummary: healthSummaryStr
        ? buildLocalizedText(healthSummaryStr, language, issueFallback?.summary)
        : undefined,
      rescueSteps,
    },
  };
}

export function parseDiagnosePayload(
  payload: unknown,
  req: {
    soil: SoilCondition;
    light: LightLevel;
    language: Language;
    photoUri?: string;
    preferredSpeciesId?: string;
  },
): DiagnoseResponse {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { status: 'error', errorCode: 'invalid_response' };
  }
  const parsed = payload as Record<string, unknown>;
  if (parsed.status !== 'UNCLEAR' && typeof parsed.isPlant !== 'boolean') {
    return { status: 'error', errorCode: 'invalid_response' };
  }

  const rawConf =
    typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
      ? parsed.confidence
      : 0.7;
  const confidence = clamp(rawConf, 0, 1);

  if (isUnclearPayload(parsed, confidence)) {
    const reason =
      typeof parsed.rejectionReason === 'string' && parsed.rejectionReason.trim().length > 0
        ? parsed.rejectionReason.trim()
        : DEFAULT_REJECTION_REASON[req.language];
    return { status: 'rejected', rejectionReason: reason, confidence };
  }

  const issueKey: IssueKey =
    typeof parsed.issueKey === 'string' && VALID_ISSUES.includes(parsed.issueKey as IssueKey)
      ? (parsed.issueKey as IssueKey)
      : 'overwatering';
  const fallback = ISSUE_FALLBACKS[issueKey];

  const identifiedName =
    typeof parsed.identifiedName === 'string' && parsed.identifiedName.trim().length > 0
      ? parsed.identifiedName.trim()
      : '';
  const botanicalName =
    typeof parsed.botanicalName === 'string' && parsed.botanicalName.trim().length > 0
      ? parsed.botanicalName.trim()
      : undefined;

  const matched =
    matchSpeciesInCatalog(botanicalName, identifiedName) ??
    (req.preferredSpeciesId ? ALL_SPECIES.find((s) => s.id === req.preferredSpeciesId) : undefined);

  const issueTitleStr =
    typeof parsed.issueTitle === 'string' && parsed.issueTitle.trim().length > 0
      ? parsed.issueTitle.trim()
      : fallback.issueTitle[req.language];
  const summaryStr =
    typeof parsed.summary === 'string' && parsed.summary.trim().length > 0
      ? parsed.summary.trim()
      : fallback.summary[req.language];
  const urgency: Severity =
    typeof parsed.urgency === 'string' && VALID_SEVERITIES.includes(parsed.urgency as Severity)
      ? (parsed.urgency as Severity)
      : fallback.urgency;

  const rawSteps = Array.isArray(parsed.rescueSteps) ? parsed.rescueSteps : [];
  const rescueSteps: RescueStep[] = [0, 1, 2].map((idx) => {
    const item = rawSteps[idx] as { title?: unknown; detail?: unknown } | undefined;
    const fbStep = fallback.steps[idx];
    const titleStr =
      typeof item?.title === 'string' && item.title.trim().length > 0
        ? item.title.trim()
        : fbStep.title[req.language];
    const detailStr =
      typeof item?.detail === 'string' && item.detail.trim().length > 0
        ? item.detail.trim()
        : fbStep.detail[req.language];
    return {
      id: `step_${idx + 1}`,
      title: buildLocalizedText(titleStr, req.language, fbStep.title),
      detail: buildLocalizedText(detailStr, req.language, fbStep.detail),
      completed: false,
    };
  });

  const petSafeFallback = typeof parsed.petSafe === 'boolean' ? parsed.petSafe : undefined;
  const petSafeCats =
    typeof parsed.petSafeCats === 'boolean'
      ? parsed.petSafeCats
      : (petSafeFallback ?? matched?.petSafeCats ?? true);
  const petSafeDogs =
    typeof parsed.petSafeDogs === 'boolean'
      ? parsed.petSafeDogs
      : (petSafeFallback ?? matched?.petSafeDogs ?? true);
  const petSafe = petSafeFallback ?? (petSafeCats && petSafeDogs);
  const toxStr =
    typeof parsed.toxicityNote === 'string' && parsed.toxicityNote.trim().length > 0
      ? parsed.toxicityNote.trim()
      : matched?.toxicityNote[req.language] ?? '';

  return {
    status: 'ok',
    result: {
      id: makeId('diag'),
      source: 'proxy',
      photoUri: req.photoUri,
      identifiedSpeciesId: matched?.id,
      identifiedName: identifiedName || matched?.commonName[req.language] || botanicalName || 'Houseplant',
      botanicalName: matched?.botanicalName ?? botanicalName,
      confidence,
      issueKey,
      issueTitle: buildLocalizedText(issueTitleStr, req.language, fallback.issueTitle),
      urgency,
      summary: buildLocalizedText(summaryStr, req.language, fallback.summary),
      soilInput: req.soil,
      lightInput: req.light,
      petSafe,
      petSafeCats,
      petSafeDogs,
      toxicityNote: toxStr ? buildLocalizedText(toxStr, req.language, matched?.toxicityNote) : undefined,
      rescueSteps,
      diagnosedAt: new Date().toISOString(),
    },
  };
}

function mapHttpStatusToErrorCode(status: number): AiErrorCode {
  if (status === 429) return 'rate_limited';
  if (status === 413) return 'payload_too_large';
  if (status === 401 || status === 403) return 'unauthorized';
  if (status >= 500) return 'server_error';
  return 'http';
}

async function postToAiProxy(
  body: Record<string, unknown>,
  externalSignal?: AbortSignal,
): Promise<{ ok: true; data: unknown } | { ok: false; errorCode: AiErrorCode; message?: string }> {
  const proxyUrl = getProxyUrl();
  if (!proxyUrl) {
    return { ok: false, errorCode: 'missing_proxy_url' };
  }
  if (externalSignal?.aborted) {
    return { ok: false, errorCode: 'cancelled' };
  }

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };
  externalSignal?.addEventListener('abort', onExternalAbort);

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(proxyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify(body),
    });

    let parsedJson: unknown = null;
    try {
      parsedJson = await response.json();
    } catch (_err) {
      parsedJson = null;
    }

    if (!response.ok) {
      return {
        ok: false,
        errorCode: mapHttpStatusToErrorCode(response.status),
        message: `HTTP ${response.status}`,
      };
    }

    if (!parsedJson || typeof parsedJson !== 'object') {
      return { ok: false, errorCode: 'invalid_response' };
    }

    return { ok: true, data: parsedJson };
  } catch (err: unknown) {
    if (externalSignal?.aborted) {
      return { ok: false, errorCode: 'cancelled' };
    }
    if (timedOut || (err instanceof Error && err.name === 'AbortError')) {
      return { ok: false, errorCode: 'timeout' };
    }
    return { ok: false, errorCode: 'network' };
  } finally {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function identifyPlantSpecies(req: IdentifyRequest): Promise<IdentifyResponse> {
  if (!getProxyUrl()) {
    return { status: 'error', errorCode: 'missing_proxy_url' };
  }
  const compressed = await compressImageForProxy(req.photoUri, req.photoBase64, req.mimeType);
  if (!compressed) {
    return { status: 'error', errorCode: 'missing_image' };
  }

  const res = await postToAiProxy(
    {
      mode: 'identify',
      language: req.language,
      imageBase64: compressed.data,
      mimeType: compressed.mimeType,
    },
    req.signal,
  );
  if (!res.ok) {
    return { status: 'error', errorCode: res.errorCode, message: res.message };
  }
  return parseIdentifyPayload(res.data, req.language);
}

export async function diagnosePlantLeaf(req: DiagnoseRequest): Promise<DiagnoseResponse> {
  if (!getProxyUrl()) {
    return { status: 'error', errorCode: 'missing_proxy_url' };
  }
  const compressed = await compressImageForProxy(req.photoUri, req.photoBase64, req.mimeType);
  if (!compressed) {
    return { status: 'error', errorCode: 'missing_image' };
  }

  const res = await postToAiProxy(
    {
      mode: 'diagnose',
      language: req.language,
      soil: req.soil,
      light: req.light,
      imageBase64: compressed.data,
      mimeType: compressed.mimeType,
    },
    req.signal,
  );
  if (!res.ok) {
    return { status: 'error', errorCode: res.errorCode, message: res.message };
  }
  return parseDiagnosePayload(res.data, {
    soil: req.soil,
    light: req.light,
    language: req.language,
    photoUri: req.photoUri,
    preferredSpeciesId: req.preferredSpeciesId,
  });
}
