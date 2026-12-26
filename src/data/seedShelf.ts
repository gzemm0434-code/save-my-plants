import type { ShelfPlant } from '@/types/models';

const MS_DAY = 24 * 60 * 60 * 1000;

export function createSeedShelf(): ShelfPlant[] {
  const now = Date.now();
  return [
    {
      id: 'seed_monty',
      speciesId: 'monstera-deliciosa',
      nickname: 'Monty',
      roomSpot: 'living_windowsill',
      potColor: '#C86D51',
      currentSoil: 'dry',
      currentLight: 'bright_indirect',
      wateringDays: 7,
      lastWateredAt: new Date(now - 9 * MS_DAY).toISOString(), // Overdue! Shows thirsty/amber badge
      wateringLog: [
        { id: 'log_m1', wateredAt: new Date(now - 9 * MS_DAY).toISOString(), soilAtTime: 'dry' },
      ],
      addedAt: new Date(now - 24 * MS_DAY).toISOString(),
      activeDiagnosis: {
        id: 'diag_monty_init',
        source: 'mock',
        identifiedSpeciesId: 'monstera-deliciosa',
        identifiedName: 'Monstera Deliciosa',
        issueKey: 'overwatering',
        issueTitle: {
          en: 'Early Yellowing Leaf Stress',
          tr: 'Başlangıç Yaprak Sararması',
          es: 'Estrés Inicial por Amarilleo',
          de: 'Beginnender Blattgelbstress',
        },
        urgency: 'medium',
        summary: {
          en: 'A lower leaf yellowed from uneven watering. Let soil breathe and resume a steady 7-day check.',
          tr: 'Düzensiz sulama nedeniyle alt yaprak sarardı. Toprağı havalandırıp 7 günlük düzenli kontrole geçin.',
          es: 'Una hoja inferior amarilleó por riego irregular. Deja airear el sustrato y sigue un ciclo de 7 días.',
          de: 'Ein unteres Blatt vergilbte durch ungleichmäßiges Gießen. Erde lüften und 7-Tage-Rhythmus einhalten.',
        },
        soilInput: 'wet',
        lightInput: 'low',
        rescueSteps: [
          {
            id: 'rs1',
            title: {
              en: 'Empty saucer & aerate soil',
              tr: 'Tabaktaki suyu boşalt ve toprağı havalandır',
              es: 'Vacía el plato y airea la tierra',
              de: 'Untersetzer leeren & Erde lockern',
            },
            detail: {
              en: 'Check drainage holes and gently loosen the top 2 cm so oxygen reaches roots.',
              tr: 'Drenaj deliklerini kontrol et ve köklerin nefes alması için üst 2 cm toprağı gevşet.',
              es: 'Revisa el drenaje y afloja suavemente los 2 cm superiores.',
              de: 'Abflusslöcher prüfen und die oberen 2 cm leicht auflockern.',
            },
            completed: true,
          },
          {
            id: 'rs2',
            title: {
              en: 'Move to bright indirect light',
              tr: 'Aydınlık dolaylı ışık alan yere taşı',
              es: 'Mueve a luz brillante indirecta',
              de: 'An helles, indirektes Licht stellen',
            },
            detail: {
              en: 'Gentle morning brightness helps the soil dry evenly without leaf scorch.',
              tr: 'Yumuşak sabah aydınlığı yaprakları yakmadan toprağın dengeli kurumasını sağlar.',
              es: 'La luz suave ayuda a secar la tierra sin quemar las hojas.',
              de: 'Sanftes Licht hilft der Erde gleichmäßig zu trocknen.',
            },
            completed: false,
          },
          {
            id: 'rs3',
            title: {
              en: 'Check leaves in 3 days',
              tr: '3 gün sonra yaprakları kontrol et',
              es: 'Revisa las hojas en 3 días',
              de: 'Blätter in 3 Tagen prüfen',
            },
            detail: {
              en: 'Confirm new stems feel firm before giving a normal deep watering.',
              tr: 'Normal sulamadan önce yeni gövdelerin diri olduğunu doğrula.',
              es: 'Confirma que los tallos nuevos estén firmes antes del próximo riego.',
              de: 'Vor dem nächsten Gießen prüfen, ob neue Stiele fest sind.',
            },
            completed: false,
          },
        ],
        diagnosedAt: new Date(now - 2 * MS_DAY).toISOString(),
        followUpDueAt: new Date(now + 1 * MS_DAY).toISOString(),
        followUpDone: false,
      },
    },
    {
      id: 'seed_luna',
      speciesId: 'phalaenopsis-orchid',
      nickname: 'Luna',
      roomSpot: 'bedroom_corner',
      potColor: '#F1EDE4',
      currentSoil: 'slightly_moist',
      currentLight: 'bright_indirect',
      wateringDays: 9,
      lastWateredAt: new Date(now - 1 * 60 * 60 * 1000).toISOString(), // Watered today (1/4 done on Care screen!)
      wateringLog: [
        { id: 'log_l1', wateredAt: new Date(now - 1 * 60 * 60 * 1000).toISOString(), soilAtTime: 'dry' },
      ],
      addedAt: new Date(now - 18 * MS_DAY).toISOString(),
    },
    {
      id: 'seed_peace',
      speciesId: 'peace-lily',
      nickname: 'Peace',
      roomSpot: 'living_windowsill',
      potColor: '#C86D51',
      currentSoil: 'slightly_moist',
      currentLight: 'low',
      wateringDays: 5,
      lastWateredAt: new Date(now - 2 * MS_DAY).toISOString(),
      wateringLog: [
        { id: 'log_p1', wateredAt: new Date(now - 2 * MS_DAY).toISOString(), soilAtTime: 'dry' },
      ],
      addedAt: new Date(now - 10 * MS_DAY).toISOString(),
    },
  ];
}
