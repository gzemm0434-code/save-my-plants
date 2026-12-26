import type { SymptomGuideItem } from '@/types/models';

export const SYMPTOMS_GUIDE: SymptomGuideItem[] = [
  {
    id: 'yellow-leaves',
    issueKey: 'overwatering',
    emoji: '🍂',
    title: {
      en: 'Yellow Leaves',
      tr: 'Sararan Yapraklar',
      es: 'Hojas Amarillas',
      de: 'Gelbe Blätter',
    },
    subtitle: {
      en: 'Most Common',
      tr: 'En Sık Görülen',
      es: 'Más común',
      de: 'Am häufigsten',
    },
    accentColor: '#C86D51',
    causes: {
      en: [
        'Overwatering or soggy soil lacking oxygen',
        'Poor pot drainage trapping standing water',
        'Sudden drop in light or cool drafts',
      ],
      tr: [
        'Aşırı sulama veya havasız, çamurumsu toprak',
        'Drenajı yetersiz saksıda biriken su',
        'Ani ışık düşüşü veya soğuk hava akımı',
      ],
      es: [
        'Exceso de riego o sustrato encharcado sin oxígeno',
        'Drenaje deficiente que retiene agua estancada',
        'Caída brusca de luz o corrientes frías',
      ],
      de: [
        'Überwässerung oder staunasse Erde ohne Sauerstoff',
        'Fehlender Wasserabfluss im Topf',
        'Plötzlicher Lichtmangel oder kalte Zugluft',
      ],
    },
    quickCheck: {
      en: 'Push your finger 5 cm into the soil. If it feels cold and wet, pause watering immediately and check drainage holes.',
      tr: 'Parmağınızı toprağa 5 cm batırın. Soğuk ve ıslaksa sulamayı hemen durdurup drenaj deliklerini kontrol edin.',
      es: 'Introduce el dedo 5 cm en la tierra. Si está fría y mojada, pausa el riego y revisa el drenaje.',
      de: 'Finger 5 cm in die Erde stecken. Fühlt sie sich kalt und nass an, Gießen pausieren und Abfluss prüfen.',
    },
  },
  {
    id: 'brown-tips',
    issueKey: 'sunburn',
    emoji: '🧡',
    title: {
      en: 'Brown Crispy Tips',
      tr: 'Kahverengi Kuru Uçlar',
      es: 'Puntas Secas y Marrones',
      de: 'Braune trockene Spitzen',
    },
    subtitle: {
      en: 'Humidity / Sun',
      tr: 'Nem / Güneş',
      es: 'Humedad / Sol',
      de: 'Luftfeuchte / Sonne',
    },
    accentColor: '#D48A29',
    causes: {
      en: [
        'Dry indoor air near radiators or AC vents',
        'Harsh direct midday sun scorching delicate leaves',
        'Mineral buildup from hard tap water',
      ],
      tr: [
        'Kalorifer veya klima yakını kuru ev havası',
        'Hassas yaprakları yakan sert öğle güneşi',
        'Kireçli musluk suyundan biriken mineraller',
      ],
      es: [
        'Aire interior seco cerca de calefacción o aire acondicionado',
        'Sol directo fuerte al mediodía quemando las hojas',
        'Acumulación de minerales del agua del grifo',
      ],
      de: [
        'Trockene Heizungsluft oder Klimaanlage',
        'Starke direkte Mittagssonne',
        'Kalk- und Mineralablagerungen durch Leitungswasser',
      ],
    },
    quickCheck: {
      en: 'Move slightly back from midday sun, switch to filtered/rested water, and trim only the brown dead edge.',
      tr: 'Öğle güneşinden biraz geriye alın, dinlenmiş su kullanın ve yalnızca kurumuş kahverengi uçları kesin.',
      es: 'Aleja la planta del sol fuerte, usa agua reposada y recorta solo la punta seca.',
      de: 'Etwas aus der Mittagssonne rücken, abgestandenes Wasser nutzen und nur trockene Ränder schneiden.',
    },
  },
  {
    id: 'fine-webs',
    issueKey: 'spider_mites',
    emoji: '🕸️',
    title: {
      en: 'Fine Webs / Sticky',
      tr: 'İnce Ağlar / Yapışkanlık',
      es: 'Telarañas Finas / Pegajoso',
      de: 'Feine Netze / Klebrig',
    },
    subtitle: {
      en: 'Spider Mites',
      tr: 'Örümcek Akarı',
      es: 'Araña Roja',
      de: 'Spinnmilben',
    },
    accentColor: '#B94538',
    causes: {
      en: [
        'Spider mites thriving in warm, dry stagnant air',
        'Tiny yellow stipple dots under leaf veins',
        'Spreading from a newly added houseplant',
      ],
      tr: [
        'Sıcak, kuru ve durgun havada hızla çoğalan örümcek akarları',
        'Yaprak altlarında minik sarı benekler',
        'Yeni alınan bir bitkiden bulaşma riski',
      ],
      es: [
        'Araña roja que prospera en aire cálido y seco',
        'Pequeños puntos amarillos bajo las hojas',
        'Contagio desde una planta recién adquirida',
      ],
      de: [
        'Spinnmilben in warmer, trockener Raumluft',
        'Winzige gelbe Pünktchen an Blattunterseiten',
        'Übertragung von einer neuen Zimmerpflanze',
      ],
    },
    quickCheck: {
      en: 'Isolate immediately from other shelf plants, rinse leaves under lukewarm shower, and wipe with diluted neem or mild soap.',
      tr: 'Hemen diğer bitkilerden ayırın, ılık suyla yaprakları yıkayın ve hafif sabunlu veya neem yağlı bezle silin.',
      es: 'Aísla la planta de inmediato, enjuaga las hojas con agua tibia y limpia con jabón suave o neem.',
      de: 'Sofort isolieren, Blätter lauwarm abbrausen und mit milder Seifenlauge oder Neemöl abwischen.',
    },
  },
  {
    id: 'sudden-drooping',
    issueKey: 'underwatering',
    emoji: '🥀',
    title: {
      en: 'Sudden Drooping',
      tr: 'Ani Sarkma',
      es: 'Caída Repentina',
      de: 'Plötzliches Hängen',
    },
    subtitle: {
      en: 'Hydration',
      tr: 'Susuzluk / Sulama',
      es: 'Hidratación',
      de: 'Wasserhaushalt',
    },
    accentColor: '#5B846B',
    causes: {
      en: [
        'Bone-dry soil pulling away from pot edges',
        'Root-bound plant drinking water faster than expected',
        'Temperature shock or soggy root collapse',
      ],
      tr: [
        'Saksı kenarlarından ayrılacak kadar kurumuş toprak',
        'Kökleri sıkışmış bitkinin suyu hızla tüketmesi',
        'Sıcaklık şoku veya aşırı ıslaklıktan kök çökmesi',
      ],
      es: [
        'Sustrato muy seco separado del borde de la maceta',
        'Raíces apretadas que absorben agua demasiado rápido',
        'Choque térmico o raíces colapsadas por exceso de agua',
      ],
      de: [
        'Knochentrockene Erde, die sich vom Topfrand löst',
        'Stark durchwurzelter Topf mit hohem Durst',
        'Temperaturschock oder nasse Wurzelfäule',
      ],
    },
    quickCheck: {
      en: 'Always feel soil first! Dry + crispy = deep bottom soak for 20 min. Wet + limp = stop watering and inspect roots.',
      tr: 'Önce toprağa dokunun! Kuruysa 20 dk alttan sulama yapın. Islak ve sarkıksa sulamayı kesip kökleri kontrol edin.',
      es: '¡Toca la tierra primero! Seca = remojo profundo 20 min. Húmeda = pausa y revisa raíces.',
      de: 'Erst Erde prüfen! Trocken = 20 Min. von unten wässern. Nass = nicht gießen, Wurzeln ansehen.',
    },
  },
];
