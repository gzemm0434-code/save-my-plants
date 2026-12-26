import type {
  DiagnosisResult,
  IdentifyResult,
  IssueKey,
  LightLevel,
  LocalizedText,
  RescueStep,
  Severity,
  SoilCondition,
} from '@/types/models';
import { ALL_SPECIES, getSpeciesById } from '@/data/species';
import { makeId } from '@/utils/careMath';
import { normalizeForSearch } from '@/utils/search';

interface IssueTemplate {
  issueTitle: LocalizedText;
  urgency: Severity;
  summary: LocalizedText;
  steps: Array<{ title: LocalizedText; detail: LocalizedText }>;
}

const ISSUE_TEMPLATES: Record<IssueKey, IssueTemplate> = {
  overwatering: {
    issueTitle: {
      en: 'Overwatering / Root Rot Risk',
      tr: 'Aşırı Sulama / Kök Çürümesi Riski',
      es: 'Exceso de Riego / Pudrición',
      de: 'Überwässerung / Wurzelfäule-Risiko',
    },
    urgency: 'high',
    summary: {
      en: 'Yellowing soft leaves combined with damp soil point to excess moisture suffocating roots. Pause watering right away.',
      tr: 'Sararan yumuşak yapraklar ve nemli toprak, köklerin havasız kaldığını gösteriyor. Sulamayı hemen durdurun.',
      es: 'Hojas amarillas blandas con sustrato húmedo indican raíces sin oxígeno. Pausa el riego de inmediato.',
      de: 'Gelbe, weiche Blätter bei feuchter Erde weisen auf Sauerstoffmangel an den Wurzeln hin. Sofort pausieren.',
    },
    steps: [
      {
        title: {
          en: 'Stop watering & drain excess water',
          tr: 'Sulamayı durdur ve fazla suyu süz',
          es: 'Detén el riego y drena el agua',
          de: 'Gießen stoppen & Wasser ablaufen lassen',
        },
        detail: {
          en: 'Empty the decorative outer pot and saucer completely; let air reach bottom drainage holes.',
          tr: 'Dış saksı ve tabaktaki tüm suyu boşaltın; drenaj deliklerinin hava almasını sağlayın.',
          es: 'Vacía el cubre maceta y el plato; deja circular aire por los agujeros inferiores.',
          de: 'Übertopf und Untersetzer vollständig leeren, damit Luft an die Wurzeln kommt.',
        },
      },
      {
        title: {
          en: 'Inspect roots & trim mushy stems',
          tr: 'Kökleri incele ve yumuşamış kısımları temizle',
          es: 'Revisa las raíces y recorta lo blando',
          de: 'Wurzeln prüfen & faule Teile entfernen',
        },
        detail: {
          en: 'Gently sniff soil. If sour or roots look brown/mushy, trim damaged parts with clean scissors and refresh airy mix.',
          tr: 'Toprak ekşi kokuyorsa veya kökler kahverengi/yumuşaksa temiz makasla kesip havadar toprakla yenileyin.',
          es: 'Si huele agrio o hay raíces oscuras y blandas, corta con tijeras limpias y renueva el sustrato.',
          de: 'Bei saurem Geruch oder matschigen braunen Wurzeln sauber abschneiden und frische Erde nehmen.',
        },
      },
      {
        title: {
          en: 'Move to gentle bright indirect light',
          tr: 'Aydınlık dolaylı ışık alan yere taşı',
          es: 'Ubica en luz brillante indirecta',
          de: 'An helles, indirektes Licht stellen',
        },
        detail: {
          en: 'Soft brightness speeds safe evaporation. Wait until the top 5 cm feels dry before watering lightly again.',
          tr: 'Yumuşak ışık toprağın güvenle kurumasını hızlandırır. Üst 5 cm kuruyana kadar tekrar sulamayın.',
          es: 'La luz suave acelera el secado. Espera a que sequen 5 cm antes de volver a regar.',
          de: 'Helligkeit hilft beim Abtrocknen. Erst gießen, wenn die oberen 5 cm trocken sind.',
        },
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
      en: 'Drooping posture with dry soil indicates your plant is simply thirsty and can usually perk up within hours.',
      tr: 'Kuru toprakla birlikte sarkık duruş bitkinin susadığını gösterir; genellikle birkaç saatte toparlanır.',
      es: 'La caída con tierra seca indica sed; suele recuperarse en pocas horas tras hidratar.',
      de: 'Hängende Blätter bei trockener Erde zeigen Durst an – erholt sich meist binnen Stunden.',
    },
    steps: [
      {
        title: {
          en: 'Give a deep 20-minute bottom soak',
          tr: '20 dakikalık derin alttan sulama yap',
          es: 'Remojo profundo desde abajo (20 min)',
          de: '20 Minuten gründlich von unten wässern',
        },
        detail: {
          en: 'Set the nursery pot in lukewarm water so dry compacted soil rehydrates evenly from roots upward.',
          tr: 'Saksıyı ılık su dolu kaba oturtun ki sertleşen kuru toprak dipten eşit şekilde ıslansın.',
          es: 'Coloca la maceta en agua tibia para rehidratar uniformemente desde las raíces.',
          de: 'Topf in lauwarmes Wasser stellen, damit sich trockene Erde gleichmäßig vollsaugt.',
        },
      },
      {
        title: {
          en: 'Drain fully & shelter from harsh sun',
          tr: 'İyice süz ve sert güneşten koru',
          es: 'Escurre bien y protege del sol fuerte',
          de: 'Gut abtropfen & vor Prallsonne schützen',
        },
        detail: {
          en: 'Allow excess water to drip out completely before returning to the shelf away from heat vents.',
          tr: 'Fazla su tamamen süzüldükten sonra kalorifer ve sert öğle güneşinden uzak rafa alın.',
          es: 'Deja escurrir por completo antes de devolverla al estante lejos de calefacción.',
          de: 'Vollständig abtropfen lassen und fern von Heizungen platzieren.',
        },
      },
      {
        title: {
          en: 'Set a steady watering cadence',
          tr: 'Düzenli sulama ritmi oluştur',
          es: 'Mantén una rutina constante de riego',
          de: 'Regelmäßigen Gießrhythmus einhalten',
        },
        detail: {
          en: 'Check soil weight every few days and track recovery on your Care tab.',
          tr: 'Birkaç günde bir saksı ağırlığını kontrol edip Bakım sekmesinden iyileşmeyi takip edin.',
          es: 'Comprueba el peso de la maceta cada pocos días en la pestaña Cuidado.',
          de: 'Alle paar Tage das Topfgewicht prüfen und im Pflege-Tab verfolgen.',
        },
      },
    ],
  },
  sunburn: {
    issueTitle: {
      en: 'Sunburn / Dry Air Scorch',
      tr: 'Güneş Yanığı / Kuru Hava Hasarı',
      es: 'Quemadura Solar / Aire Seco',
      de: 'Sonnenbrand / Trockene Luft',
    },
    urgency: 'medium',
    summary: {
      en: 'Crispy brown edges suggest intense light or dry air drew moisture out faster than roots could replace it.',
      tr: 'Kuru kahverengi kenarlar sert güneş veya kuru havanın yaprak nemini hızla çektiğini gösteriyor.',
      es: 'Bordes secos y marrones indican sol intenso o aire demasiado seco.',
      de: 'Knusprige braune Ränder entstehen durch pralle Sonne oder zu trockene Luft.',
    },
    steps: [
      {
        title: {
          en: 'Shift away from direct noon sun',
          tr: 'Doğrudan öğle güneşinden uzaklaştır',
          es: 'Aleja del sol directo de mediodía',
          de: 'Aus der direkten Mittagssonne rücken',
        },
        detail: {
          en: 'Move 1 meter back from the window or filter harsh rays through a sheer curtain.',
          tr: 'Pencereden 1 metre geriye çekin veya sert ışığı tül perde ile yumuşatın.',
          es: 'Retrocede 1 metro o filtra la luz con una cortina ligera.',
          de: 'Etwa 1 Meter zurücksetzen oder mit einem dünnen Vorhang schattieren.',
        },
      },
      {
        title: {
          en: 'Hydrate with rested room-temp water',
          tr: 'Dinlenmiş oda sıcaklığı suyuyla sula',
          es: 'Hidrata con agua reposada tibia',
          de: 'Mit abgestandenem Wasser gießen',
        },
        detail: {
          en: 'Water deeply if soil is dry, and consider grouping plants together to boost natural humidity.',
          tr: 'Toprak kuruysa iyice sulayın; doğal nemi artırmak için bitkileri bir arada gruplandırın.',
          es: 'Riega bien si está seca y agrupa tus plantas para elevar la humedad ambiental.',
          de: 'Bei trockener Erde durchgießen und Pflanzen zur Luftbefeuchtung gruppieren.',
        },
      },
      {
        title: {
          en: 'Trim only the crispy dead tips',
          tr: 'Yalnızca kurumuş uçları nazikçe kes',
          es: 'Recorta solo las puntas secas',
          de: 'Nur trockene braune Spitzen kürzen',
        },
        detail: {
          en: 'Leave healthy green tissue untouched so the plant keeps feeding new growth.',
          tr: 'Sağlıklı yeşil dokuyu kesmeden bırakın ki bitki yeni yaprakları beslemeye devam etsin.',
          es: 'Deja el tejido verde intacto para no frenar el crecimiento nuevo.',
          de: 'Gesundes grünes Gewebe stehen lassen, damit neue Triebe wachsen.',
        },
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
      en: 'Dark ringed spots form when water sits on leaves in stagnant humid air. Prompt airflow stops spread quickly.',
      tr: 'Halkalı koyu lekeler yaprakların ıslak ve havasız kalmasından oluşur. Hava akımı yayılımı hızla durdurur.',
      es: 'Las manchas oscuras aparecen con hojas húmedas y poco aire.',
      de: 'Dunkle Flecken entstehen durch nasse Blätter in stehender Luft.',
    },
    steps: [
      {
        title: {
          en: 'Remove heavily spotted leaves',
          tr: 'Yoğun lekeli yaprakları temizle',
          es: 'Retira las hojas más afectadas',
          de: 'Stark befallene Blätter entfernen',
        },
        detail: {
          en: 'Use alcohol-wiped shears and discard removed leaves away from other plants.',
          tr: 'Dezenfekte edilmiş makasla kesin ve yaprakları diğer bitkilerden uzaklaştırın.',
          es: 'Usa tijeras desinfectadas y desecha lejos de otras plantas.',
          de: 'Mit sauberer Schere abschneiden und separat entsorgen.',
        },
      },
      {
        title: {
          en: 'Keep foliage dry & boost airflow',
          tr: 'Yaprakları kuru tut ve havalandır',
          es: 'Mantén el follaje seco y aireado',
          de: 'Blätter trocken halten & lüften',
        },
        detail: {
          en: 'Stop misting immediately and always water straight onto soil in the morning.',
          tr: 'Fısfıslamayı bırakın; suyunu sabahları doğrudan toprağa verin.',
          es: 'Deja de pulverizar y riega siempre directo a la tierra por la mañana.',
          de: 'Nicht mehr besprühen und morgens direkt auf die Erde gießen.',
        },
      },
      {
        title: {
          en: 'Apply gentle antifungal check in 3 days',
          tr: '3 gün sonra yeni leke kontrolü yap',
          es: 'Revisa manchas nuevas en 3 días',
          de: 'Nach 3 Tagen auf neue Flecken prüfen',
        },
        detail: {
          en: 'Consider a diluted baking-soda or neem treatment if new spots continue to appear.',
          tr: 'Yeni leke çıkarsa seyreltilmiş neem yağı veya doğal mantar önleyici uygulayın.',
          es: 'Usa aceite de neem diluido si siguen apareciendo nuevas manchas.',
          de: 'Bei neuen Flecken verdünntes Neemöl erwägen.',
        },
      },
    ],
  },
  spider_mites: {
    issueTitle: {
      en: 'Spider Mites / Pests Detected',
      tr: 'Örümcek Akarı / Zararlı Tespiti',
      es: 'Araña Roja / Plagas Detectadas',
      de: 'Spinnmilben / Schädlinge erkannt',
    },
    urgency: 'high',
    summary: {
      en: 'Fine silk webbing and sticky stippling indicate spider mites. Isolate quickly to protect your other shelf plants.',
      tr: 'İnce ağlar ve yapışkan benekler örümcek akarını gösteriyor. Raftaki diğer bitkileri korumak için hemen ayırın.',
      es: 'Telarañas finas y puntos pegajosos señalan araña roja. Aísla la planta pronto.',
      de: 'Feine Netze deuten auf Spinnmilben hin. Sofort von anderen Pflanzen trennen.',
    },
    steps: [
      {
        title: {
          en: 'Isolate immediately from your shelf',
          tr: 'Hemen diğer bitkilerden ayır',
          es: 'Aísla de inmediato del estante',
          de: 'Sofort vom Regal isolieren',
        },
        detail: {
          en: 'Move it to a separate room for 2 weeks so microscopic mites cannot jump onto neighboring leaves.',
          tr: 'Mite akarlarının komşu bitkilere geçmemesi için 2 hafta ayrı bir odaya alın.',
          es: 'Llévatela a otra habitación por 2 semanas para proteger a sus vecinas.',
          de: 'Für 2 Wochen getrennt aufstellen, damit keine Nachbarpflanze befallen wird.',
        },
      },
      {
        title: {
          en: 'Rinse & wipe every leaf underside',
          tr: 'Tüm yaprak altlarını yıka ve sil',
          es: 'Enjuaga y limpia el envés foliar',
          de: 'Blattunterseiten abbrausen & abwischen',
        },
        detail: {
          en: 'Give a lukewarm shower blast, then wipe undersides with diluted insecticidal soap or neem oil.',
          tr: 'Ilık suyla duş aldırın; ardından yaprak altlarını seyreltilmiş arap sabunu veya neem yağıyla silin.',
          es: 'Enjuaga con agua tibia y limpia el envés con jabón potásico o neem.',
          de: 'Lauwarm abbrausen und mit milder Seifenlauge oder Neemöl abwischen.',
        },
      },
      {
        title: {
          en: 'Repeat wipe & inspect in 3 days',
          tr: '3 gün sonra tekrar sil ve kontrol et',
          es: 'Repite y revisa en 3 días',
          de: 'Nach 3 Tagen erneut prüfen & wischen',
        },
        detail: {
          en: 'Mite eggs hatch every few days, so a 3-day follow-up stops the cycle permanently.',
          tr: 'Akar yumurtaları birkaç günde açılır; 3 günlük tekrar döngüyü kesin olarak kırar.',
          es: 'Los huevos eclosionan rápido; repetir en 3 días corta el ciclo.',
          de: 'Eier schlüpfen rasch – der 3-Tage-Check bricht den Zyklus.',
        },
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
      en: 'Leggy stems and fading lower leaves signal the plant is stretching for light. A brighter spot will revive compact growth.',
      tr: 'Cılız uzayan gövdeler ve solan alt yapraklar ışık arayışını gösterir. Daha aydınlık bir nokta bitkiyi canlandırır.',
      es: 'Tallos alargados y hojas pálidas muestran falta de luz.',
      de: 'Lange dünne Triebe zeigen Lichtmangel an.',
    },
    steps: [
      {
        title: {
          en: 'Shift closer to a bright window',
          tr: 'Aydınlık bir pencereye yaklaştır',
          es: 'Acerca a una ventana luminosa',
          de: 'Näher ans helle Fenster stellen',
        },
        detail: {
          en: 'Increase brightness gradually over 5 days so shade-adapted leaves do not scorch.',
          tr: 'Yaprakların yanmaması için ışığı 5 gün içinde kademeli olarak artırın.',
          es: 'Aumenta la luz gradualmente durante 5 días.',
          de: 'Helligkeit langsam über 5 Tage steigern.',
        },
      },
      {
        title: {
          en: 'Dust leaves & rotate the pot',
          tr: 'Yaprakların tozunu al ve saksıyı çevir',
          es: 'Limpia el polvo y gira la maceta',
          de: 'Blätter entstauben & Topf drehen',
        },
        detail: {
          en: 'Clean foliage absorbs up to 30% more indoor sunlight.',
          tr: 'Temiz yapraklar iç mekan ışığını çok daha verimli emer.',
          es: 'Las hojas limpias absorben mucha más luz.',
          de: 'Saubere Blätter nehmen deutlich mehr Licht auf.',
        },
      },
      {
        title: {
          en: 'Reduce watering slightly',
          tr: 'Sulama sıklığını hafifçe azalt',
          es: 'Reduce un poco la frecuencia de riego',
          de: 'Gießen leicht reduzieren',
        },
        detail: {
          en: 'Plants drink less in lower light—always verify the top soil dries first.',
          tr: 'Az ışıkta bitkiler daha az su tüketir; önce üst toprağın kuruduğunu kontrol edin.',
          es: 'En sombra beben menos; revisa que seque la tierra primero.',
          de: 'Bei wenig Licht brauchen Pflanzen weniger Wasser.',
        },
      },
    ],
  },
};

export interface DiagnoseRequest {
  photoUri?: string;
  photoBase64?: string;
  preferredSpeciesId?: string;
  forcedIssueKey?: IssueKey;
  soil: SoilCondition;
  light: LightLevel;
}

export interface IdentifyRequest {
  photoUri?: string;
  photoBase64?: string;
  preferredSpeciesId?: string;
}

function matchSpeciesInCatalog(rawName?: string) {
  if (!rawName) return undefined;
  const q = normalizeForSearch(rawName);
  if (!q) return undefined;
  return ALL_SPECIES.find(
    (s) =>
      normalizeForSearch(s.id) === q ||
      normalizeForSearch(s.botanicalName).includes(q) ||
      q.includes(normalizeForSearch(s.botanicalName)) ||
      Object.values(s.commonName).some(
        (n) => normalizeForSearch(n).includes(q) || q.includes(normalizeForSearch(n)),
      ) ||
      s.searchTags.some((tag) => normalizeForSearch(tag) === q),
  );
}

function buildGeminiParts(prompt: string, photoBase64?: string) {
  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }];
  if (photoBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: photoBase64,
      },
    });
  }
  return parts;
}

function inferIssueFromInputs(soil: SoilCondition, light: LightLevel, fallback?: IssueKey): IssueKey {
  if (fallback === 'spider_mites' || fallback === 'fungal_spot') return fallback;
  if (soil === 'wet') return light === 'low' ? 'overwatering' : 'fungal_spot';
  if (soil === 'dry' && light === 'direct_sun') return 'sunburn';
  if (soil === 'dry') return 'underwatering';
  if (light === 'low') return 'low_light_stress';
  return fallback ?? 'overwatering';
}

export function buildLocalDiagnosis(req: DiagnoseRequest): DiagnosisResult {
  const issueKey = inferIssueFromInputs(req.soil, req.light, req.forcedIssueKey);
  const template = ISSUE_TEMPLATES[issueKey];
  const species = getSpeciesById(req.preferredSpeciesId ?? 'monstera-deliciosa');
  const rescueSteps: RescueStep[] = template.steps.map((s, idx) => ({
    id: `step_${idx + 1}`,
    title: s.title,
    detail: s.detail,
    completed: false,
  }));

  return {
    id: makeId('diag'),
    source: 'mock',
    photoUri: req.photoUri,
    identifiedSpeciesId: species?.id,
    identifiedName: species ? species.commonName.en : 'Houseplant',
    issueKey,
    issueTitle: template.issueTitle,
    urgency: template.urgency,
    summary: template.summary,
    soilInput: req.soil,
    lightInput: req.light,
    rescueSteps,
    diagnosedAt: new Date().toISOString(),
  };
}

export async function diagnosePlantLeaf(req: DiagnoseRequest): Promise<DiagnosisResult> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey || (!req.photoUri && !req.photoBase64)) {
    await new Promise((r) => setTimeout(r, 850));
    return buildLocalDiagnosis(req);
  }

  try {
    const prompt = [
      'You are an emergency houseplant doctor. Analyze the plant photo and leaf issue using the user verification context.',
      `Soil condition: ${req.soil}. Light exposure: ${req.light}.`,
      'Return JSON only with keys: identifiedName (common or Latin plant name string), issueKey (one of overwatering, underwatering, sunburn, fungal_spot, spider_mites, low_light_stress), urgency (low|medium|high).',
    ].join(' ');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: buildGeminiParts(prompt, req.photoBase64) }],
        }),
      },
    );

    if (!response.ok) {
      return buildLocalDiagnosis(req);
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned) as {
      identifiedName?: string;
      issueKey?: IssueKey;
      urgency?: Severity;
    };

    const issueKey: IssueKey =
      parsed.issueKey && ISSUE_TEMPLATES[parsed.issueKey]
        ? parsed.issueKey
        : inferIssueFromInputs(req.soil, req.light, req.forcedIssueKey);

    const matched = matchSpeciesInCatalog(parsed.identifiedName);
    const base = buildLocalDiagnosis({
      ...req,
      preferredSpeciesId: matched?.id ?? req.preferredSpeciesId,
      forcedIssueKey: issueKey,
    });
    return {
      ...base,
      source: 'gemini',
      identifiedSpeciesId: matched?.id ?? base.identifiedSpeciesId,
      identifiedName: parsed.identifiedName || base.identifiedName,
      urgency: parsed.urgency || base.urgency,
    };
  } catch {
    return buildLocalDiagnosis(req);
  }
}

export async function identifyPlantSpecies(req: IdentifyRequest): Promise<IdentifyResult> {
  const fallbackSpecies =
    getSpeciesById(req.preferredSpeciesId) ??
    ALL_SPECIES.find((s) => s.id === 'monstera-deliciosa') ??
    ALL_SPECIES[0];

  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey || (!req.photoUri && !req.photoBase64)) {
    await new Promise((r) => setTimeout(r, 850));
    return {
      speciesId: fallbackSpecies.id,
      speciesName: fallbackSpecies.commonName.en,
      source: 'local',
      confidence: 'medium',
    };
  }

  try {
    const prompt = [
      'Identify the houseplant or flower in this photo.',
      'Return JSON only with keys: commonName (string), botanicalName (string), confidence ("high"|"medium").',
    ].join(' ');

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: buildGeminiParts(prompt, req.photoBase64) }],
        }),
      },
    );

    if (!response.ok) {
      return {
        speciesId: fallbackSpecies.id,
        speciesName: fallbackSpecies.commonName.en,
        source: 'local',
        confidence: 'medium',
      };
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned) as {
      commonName?: string;
      botanicalName?: string;
      confidence?: 'high' | 'medium';
    };

    const matched =
      matchSpeciesInCatalog(parsed.botanicalName) ??
      matchSpeciesInCatalog(parsed.commonName);

    if (matched) {
      return {
        speciesId: matched.id,
        speciesName: matched.commonName.en,
        source: 'gemini',
        confidence: parsed.confidence ?? 'high',
      };
    }

    return {
      speciesId: 'custom',
      speciesName: parsed.commonName || parsed.botanicalName || fallbackSpecies.commonName.en,
      source: 'gemini',
      confidence: parsed.confidence ?? 'medium',
    };
  } catch {
    return {
      speciesId: fallbackSpecies.id,
      speciesName: fallbackSpecies.commonName.en,
      source: 'local',
      confidence: 'medium',
    };
  }
}
