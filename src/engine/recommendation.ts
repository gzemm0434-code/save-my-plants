import type {
  LightLevel,
  RiskTag,
  SmartRecommendation,
  SoilCondition,
  Species,
} from '@/types/models';

export function evaluatePlantMatch(
  species: Pick<Species, 'idealLight' | 'idealSoil' | 'wateringDays'>,
  currentSoil: SoilCondition,
  currentLight: LightLevel,
): SmartRecommendation {
  const riskTags: RiskTag[] = [];
  const lovesDry = species.idealSoil === 'dry';
  const lovesMoist = species.idealSoil === 'slightly_moist';
  const lovesShade = species.idealLight === 'low';
  const lovesSun = species.idealLight === 'direct_sun';

  // Critical combo 1: Dry-loving succulent/cactus sitting in wet soil + low light
  if (lovesDry && currentSoil === 'wet' && currentLight === 'low') {
    return {
      level: 'danger',
      riskTags: ['root_rot', 'overwater', 'low_light'],
      headlineKey: 'rec.rootRotDangerTitle',
      messageKey: 'rec.rootRotDangerMsg',
      adjustedNextWaterDays: species.wateringDays + 5,
    };
  }

  // Critical combo 2: Shade/moisture-loving plant in dry soil + harsh direct sun
  if ((lovesShade || species.idealLight === 'bright_indirect') && currentSoil === 'dry' && currentLight === 'direct_sun') {
    return {
      level: 'danger',
      riskTags: ['leaf_scorch', 'dehydration'],
      headlineKey: 'rec.scorchDangerTitle',
      messageKey: 'rec.scorchDangerMsg',
      adjustedNextWaterDays: 0,
    };
  }

  // Any plant in wet soil + low light risks root rot / fungal issues
  if (currentSoil === 'wet' && currentLight === 'low') {
    return {
      level: 'danger',
      riskTags: ['root_rot', 'fungal_risk'],
      headlineKey: 'rec.soggyShadeTitle',
      messageKey: 'rec.soggyShadeMsg',
      adjustedNextWaterDays: species.wateringDays + 3,
    };
  }

  // Dry-loving plant with wet soil
  if (lovesDry && currentSoil === 'wet') {
    return {
      level: 'danger',
      riskTags: ['root_rot', 'overwater'],
      headlineKey: 'rec.overwaterSucculentTitle',
      messageKey: 'rec.overwaterSucculentMsg',
      adjustedNextWaterDays: species.wateringDays + 4,
    };
  }

  // Direct sun mismatch for shade-loving species
  if (lovesShade && currentLight === 'direct_sun') {
    riskTags.push('leaf_scorch');
    return {
      level: 'caution',
      riskTags,
      headlineKey: 'rec.tooBrightTitle',
      messageKey: 'rec.tooBrightMsg',
      adjustedNextWaterDays: currentSoil === 'dry' ? 0 : Math.max(1, species.wateringDays - 2),
    };
  }

  // Sun-loving plant in low light
  if (lovesSun && currentLight === 'low') {
    riskTags.push('low_light');
    return {
      level: 'caution',
      riskTags,
      headlineKey: 'rec.needsMoreSunTitle',
      messageKey: 'rec.needsMoreSunMsg',
      adjustedNextWaterDays: currentSoil === 'wet' ? species.wateringDays + 3 : species.wateringDays + 2,
    };
  }

  // Wet soil on a plant preferring slightly moist
  if (lovesMoist && currentSoil === 'wet') {
    riskTags.push('overwater');
    return {
      level: 'caution',
      riskTags,
      headlineKey: 'rec.pauseWaterTitle',
      messageKey: 'rec.pauseWaterMsg',
      adjustedNextWaterDays: Math.max(3, Math.ceil(species.wateringDays * 0.8) + 2),
    };
  }

  // Dry soil on a moisture-loving plant
  if (lovesMoist && currentSoil === 'dry') {
    riskTags.push('dehydration');
    return {
      level: 'caution',
      riskTags,
      headlineKey: 'rec.waterSoonTitle',
      messageKey: 'rec.waterSoonMsg',
      adjustedNextWaterDays: 0,
    };
  }

  // Slight light difference (e.g., bright_indirect vs low)
  if (currentLight !== species.idealLight) {
    riskTags.push(currentLight === 'low' ? 'low_light' : 'leaf_scorch');
    return {
      level: 'caution',
      riskTags,
      headlineKey: 'rec.lightAdjustTitle',
      messageKey: 'rec.lightAdjustMsg',
      adjustedNextWaterDays: species.wateringDays,
    };
  }

  // Optimal match!
  return {
    level: 'optimal',
    riskTags: [],
    headlineKey: 'rec.optimalTitle',
    messageKey: 'rec.optimalMsg',
    adjustedNextWaterDays:
      currentSoil === 'dry' ? 1 : currentSoil === 'wet' ? species.wateringDays + 2 : species.wateringDays,
  };
}
