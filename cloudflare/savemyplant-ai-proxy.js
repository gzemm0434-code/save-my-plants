const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_BODY_BYTES = 4194304;
const MAX_IMAGE_BASE64_CHARS = 3500000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const RATE_LIMIT_WINDOW_MS = 60000;
const UPSTREAM_TIMEOUT_MS = 20000;
const MIN_PLANT_CONFIDENCE = 0.55;

const ALLOWED_LANGUAGES = ['en', 'tr', 'es', 'de'];
const LANGUAGE_NAMES = {
  en: 'English',
  tr: 'Turkish',
  es: 'Spanish',
  de: 'German',
};

const ALLOWED_SOILS = ['dry', 'slightly_moist', 'wet'];
const ALLOWED_LIGHTS = ['low', 'bright_indirect', 'direct_sun'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_ISSUES = [
  'overwatering',
  'underwatering',
  'sunburn',
  'fungal_spot',
  'spider_mites',
  'low_light_stress',
  'nutrient_deficiency',
];
const ALLOWED_SEVERITIES = ['low', 'medium', 'high'];
const ALLOWED_CATEGORIES = ['plant', 'flower'];
const ALLOWED_DIFFICULTIES = ['easy', 'moderate', 'expert'];
const ALLOWED_HUMIDITIES = ['low', 'medium', 'high'];

const DEFAULT_UNCLEAR_MESSAGES = {
  en: 'No clear plant detected. Please take a well-lit, focused photo of a plant, flower, or leaf.',
  tr: 'Net bir bitki algilanamadi. Lutfen iyi isikta net bir bitki, cicek veya yaprak fotografi cekin.',
  es: 'No se detecto una planta clara. Toma una foto enfocada y con buena luz de una planta, flor u hoja.',
  de: 'Keine deutliche Pflanze erkannt. Bitte mache ein scharfes Foto einer Pflanze, Blume oder eines Blattes bei gutem Licht.',
};

const SYSTEM_INSTRUCTION =
  'You are SaveMyPlant Vision AI, a strict botanical health and plant identification assistant. ' +
  'CRITICAL GUARDRAIL: Inspect the image first. Set isPlant=true and status="OK" ONLY when a real living plant, houseplant, flower, leaf, stem, succulent, cactus, herb, or potted plant is clearly visible and sharp enough to analyze. ' +
  'If the image is blurry, too dark, overexposed, blank, obstructed, silly, or shows anything other than a real plant (human face, hand, pet, keyboard, cup, table, wall, car, food, meme, drawing, screenshot, or random object), set status="UNCLEAR", isPlant=false, confidence below 0.3, and provide a short polite rejectionReason in the requested language. Never guess or hallucinate a species or diagnosis when unclear. ' +
  'Always also inspect for visible plant diseases, pests, leaf spots, yellowing, browning, wilting, or stress. ' +
  'Always respond strictly with valid JSON matching the requested schema, with no markdown code fences or extra text.';

const IDENTIFY_SCHEMA = {
  type: 'OBJECT',
  required: ['status', 'isPlant', 'confidence'],
  properties: {
    status: { type: 'STRING', enum: ['OK', 'UNCLEAR'] },
    isPlant: { type: 'BOOLEAN' },
    confidence: { type: 'NUMBER' },
    rejectionReason: { type: 'STRING' },
    commonName: { type: 'STRING' },
    botanicalName: { type: 'STRING' },
    category: { type: 'STRING', enum: ALLOWED_CATEGORIES },
    wateringDays: { type: 'INTEGER' },
    idealLight: { type: 'STRING', enum: ALLOWED_LIGHTS },
    idealSoil: { type: 'STRING', enum: ALLOWED_SOILS },
    difficulty: { type: 'STRING', enum: ALLOWED_DIFFICULTIES },
    humidity: { type: 'STRING', enum: ALLOWED_HUMIDITIES },
    petSafe: { type: 'BOOLEAN' },
    petSafeCats: { type: 'BOOLEAN' },
    petSafeDogs: { type: 'BOOLEAN' },
    toxicityNote: { type: 'STRING' },
    careTip: { type: 'STRING' },
    hasIssue: { type: 'BOOLEAN' },
    issueKey: { type: 'STRING', enum: ALLOWED_ISSUES },
    issueTitle: { type: 'STRING' },
    urgency: { type: 'STRING', enum: ALLOWED_SEVERITIES },
    healthSummary: { type: 'STRING' },
    rescueSteps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['title', 'detail'],
        properties: {
          title: { type: 'STRING' },
          detail: { type: 'STRING' },
        },
      },
    },
  },
};

const DIAGNOSE_SCHEMA = {
  type: 'OBJECT',
  required: ['status', 'isPlant', 'confidence'],
  properties: {
    status: { type: 'STRING', enum: ['OK', 'UNCLEAR'] },
    isPlant: { type: 'BOOLEAN' },
    confidence: { type: 'NUMBER' },
    rejectionReason: { type: 'STRING' },
    identifiedName: { type: 'STRING' },
    botanicalName: { type: 'STRING' },
    issueKey: { type: 'STRING', enum: ALLOWED_ISSUES },
    issueTitle: { type: 'STRING' },
    urgency: { type: 'STRING', enum: ALLOWED_SEVERITIES },
    summary: { type: 'STRING' },
    petSafe: { type: 'BOOLEAN' },
    petSafeCats: { type: 'BOOLEAN' },
    petSafeDogs: { type: 'BOOLEAN' },
    toxicityNote: { type: 'STRING' },
    rescueSteps: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['title', 'detail'],
        properties: {
          title: { type: 'STRING' },
          detail: { type: 'STRING' },
        },
      },
    },
  },
};

const rateLimitStore = new Map();

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(body, status, extraHeaders) {
  const headers = Object.assign(
    { 'Content-Type': 'application/json; charset=utf-8' },
    CORS_HEADERS,
    extraHeaders || {}
  );
  return new Response(JSON.stringify(body), { status: status, headers: headers });
}

function checkRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const entry = rateLimitStore.get(key);

  if (rateLimitStore.size > 5000) {
    rateLimitStore.forEach(function (val, k) {
      if (now - val.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitStore.delete(k);
      }
    });
  }

  if (!entry || now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(key, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const remainingMs = RATE_LIMIT_WINDOW_MS - (now - entry.windowStart);
    const retryAfterSec = Math.max(1, Math.ceil(remainingMs / 1000));
    return { allowed: false, retryAfterSec: retryAfterSec };
  }

  entry.count = entry.count + 1;
  rateLimitStore.set(key, entry);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Future subscription verification hook (e.g. RevenueCat REST API check).
 * Return { ok: true } to allow, or { ok: false, status: 401, errorCode: 'UNAUTHORIZED', message: '...' }.
 */
async function authorizeRequest(_request, _env) {
  return { ok: true };
}

function buildIdentifyPrompt(language) {
  const langName = LANGUAGE_NAMES[language];
  return [
    'Mode: PLANT IDENTIFICATION AND HEALTH CHECK.',
    'Write all human-readable fields naturally in ' + langName + '.',
    'If photo is blurry, dark, unreadable, or NOT a real plant/leaf/flower, return:',
    '{"status":"UNCLEAR","isPlant":false,"confidence":0.1,"rejectionReason":"<short polite message in ' + langName + '>"}',
    'Otherwise identify the plant AND check for visible diseases, pests, spots, yellowing, browning, or stress. Return JSON with:',
    'status ("OK"), isPlant (true), confidence (0..1), rejectionReason (""),',
    'commonName (in ' + langName + '), botanicalName (Latin binomial),',
    'category ("plant" or "flower"), wateringDays (integer 1..60),',
    'idealLight ("low"|"bright_indirect"|"direct_sun"),',
    'idealSoil ("dry"|"slightly_moist"|"wet"),',
    'difficulty ("easy"|"moderate"|"expert"),',
    'humidity ("low"|"medium"|"high"),',
    'petSafe (boolean true only if safe for BOTH cats and dogs),',
    'petSafeCats (boolean), petSafeDogs (boolean),',
    'toxicityNote (1 concise sentence in ' + langName + '),',
    'careTip (1-2 concise care sentences in ' + langName + '),',
    'hasIssue (boolean: true if any disease, pest, leaf damage, rot, scorch, wilting, or nutrient deficiency is visible; false if plant looks healthy),',
    'issueKey (only if hasIssue=true, one of: "overwatering"|"underwatering"|"sunburn"|"fungal_spot"|"spider_mites"|"low_light_stress"|"nutrient_deficiency"),',
    'issueTitle (short clear title in ' + langName + ' if hasIssue=true, else ""),',
    'urgency ("low"|"medium"|"high"),',
    'healthSummary (1 concise sentence in ' + langName + ' describing the detected issue or confirming it looks healthy),',
    'rescueSteps (if hasIssue=true, array of EXACTLY 3 objects with "title" and "detail" in ' + langName + '; else empty array []).',
  ].join('\n');
}

function buildDiagnosePrompt(language, soil, light) {
  const langName = LANGUAGE_NAMES[language];
  return [
    'Mode: EMERGENCY PLANT HEALTH DIAGNOSIS.',
    'Write all human-readable fields naturally in ' + langName + '.',
    'User check-in context: currentSoil="' + soil + '", currentLight="' + light + '".',
    'If photo is blurry, dark, unreadable, or NOT a real plant/leaf/flower, return:',
    '{"status":"UNCLEAR","isPlant":false,"confidence":0.1,"rejectionReason":"<short polite message in ' + langName + '>"}',
    'Otherwise analyze visible leaf/stem health combining photo + soil/light context and return JSON with:',
    'status ("OK"), isPlant (true), confidence (0..1), rejectionReason (""),',
    'identifiedName (in ' + langName + '), botanicalName (Latin binomial),',
    'issueKey ("overwatering"|"underwatering"|"sunburn"|"fungal_spot"|"spider_mites"|"low_light_stress"|"nutrient_deficiency"),',
    'issueTitle (short clear title in ' + langName + '),',
    'urgency ("low"|"medium"|"high"),',
    'summary (1-2 concise sentences in ' + langName + '),',
    'petSafe (boolean true only if safe for BOTH cats and dogs),',
    'petSafeCats (boolean), petSafeDogs (boolean),',
    'toxicityNote (1 concise sentence in ' + langName + '),',
    'rescueSteps (array of EXACTLY 3 objects with "title" and "detail" in ' + langName + ').',
  ].join('\n');
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return null;
  }
  const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct;
    }
    return null;
  } catch (_err) {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end <= start) {
      return null;
    }
    try {
      const sliced = JSON.parse(cleaned.slice(start, end + 1));
      if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
        return sliced;
      }
      return null;
    } catch (_innerErr) {
      return null;
    }
  }
}

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function cleanString(val, fallback) {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.length > 0) {
      return trimmed;
    }
  }
  return fallback || '';
}

function sanitizeImageBase64(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const prefixIdx = trimmed.indexOf(';base64,');
  const data = prefixIdx !== -1 && trimmed.indexOf('data:') === 0
    ? trimmed.slice(prefixIdx + 8)
    : trimmed;
  if (data.length < 32 || data.length > MAX_IMAGE_BASE64_CHARS) {
    return null;
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(data)) {
    return null;
  }
  return data.replace(/\s+/g, '');
}

function normalizeSteps(rawSteps) {
  const arr = Array.isArray(rawSteps) ? rawSteps : [];
  const steps = [];
  for (let i = 0; i < 3; i = i + 1) {
    const step = arr[i] && typeof arr[i] === 'object' ? arr[i] : {};
    steps.push({
      title: cleanString(step.title, ''),
      detail: cleanString(step.detail, ''),
    });
  }
  return steps;
}

function normalizeModelOutput(parsed, mode, language) {
  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  const rawConf = typeof parsed.confidence === 'number' && isFinite(parsed.confidence)
    ? parsed.confidence
    : 0.7;
  const confidence = clamp(rawConf, 0, 1);

  if (parsed.status === 'UNCLEAR' || parsed.isPlant === false || confidence < MIN_PLANT_CONFIDENCE) {
    return {
      status: 'UNCLEAR',
      isPlant: false,
      confidence: confidence,
      rejectionReason: cleanString(parsed.rejectionReason, DEFAULT_UNCLEAR_MESSAGES[language]),
    };
  }

  if (typeof parsed.isPlant !== 'boolean') {
    return null;
  }

  const petSafeCats = typeof parsed.petSafeCats === 'boolean'
    ? parsed.petSafeCats
    : (typeof parsed.petSafe === 'boolean' ? parsed.petSafe : true);
  const petSafeDogs = typeof parsed.petSafeDogs === 'boolean'
    ? parsed.petSafeDogs
    : (typeof parsed.petSafe === 'boolean' ? parsed.petSafe : true);
  const petSafe = petSafeCats && petSafeDogs;

  if (mode === 'identify') {
    const commonName = cleanString(parsed.commonName, '');
    const botanicalName = cleanString(parsed.botanicalName, '');
    if (!commonName && !botanicalName) {
      return null;
    }
    const rawDays = typeof parsed.wateringDays === 'number' && isFinite(parsed.wateringDays)
      ? Math.round(parsed.wateringDays)
      : 7;
    const hasIssue = parsed.hasIssue === true;
    return {
      status: 'OK',
      isPlant: true,
      confidence: confidence,
      rejectionReason: '',
      commonName: commonName || botanicalName,
      botanicalName: botanicalName || commonName,
      category: ALLOWED_CATEGORIES.indexOf(parsed.category) !== -1 ? parsed.category : 'plant',
      wateringDays: clamp(rawDays, 1, 60),
      idealLight: ALLOWED_LIGHTS.indexOf(parsed.idealLight) !== -1 ? parsed.idealLight : 'bright_indirect',
      idealSoil: ALLOWED_SOILS.indexOf(parsed.idealSoil) !== -1 ? parsed.idealSoil : 'slightly_moist',
      difficulty: ALLOWED_DIFFICULTIES.indexOf(parsed.difficulty) !== -1 ? parsed.difficulty : 'moderate',
      humidity: ALLOWED_HUMIDITIES.indexOf(parsed.humidity) !== -1 ? parsed.humidity : 'medium',
      petSafe: petSafe,
      petSafeCats: petSafeCats,
      petSafeDogs: petSafeDogs,
      toxicityNote: cleanString(parsed.toxicityNote, ''),
      careTip: cleanString(parsed.careTip, ''),
      hasIssue: hasIssue,
      issueKey: hasIssue && ALLOWED_ISSUES.indexOf(parsed.issueKey) !== -1 ? parsed.issueKey : '',
      issueTitle: hasIssue ? cleanString(parsed.issueTitle, '') : '',
      urgency: hasIssue && ALLOWED_SEVERITIES.indexOf(parsed.urgency) !== -1 ? parsed.urgency : 'low',
      healthSummary: cleanString(parsed.healthSummary, ''),
      rescueSteps: hasIssue ? normalizeSteps(parsed.rescueSteps) : [],
    };
  }

  return {
    status: 'OK',
    isPlant: true,
    confidence: confidence,
    rejectionReason: '',
    identifiedName: cleanString(parsed.identifiedName, cleanString(parsed.botanicalName, 'Houseplant')),
    botanicalName: cleanString(parsed.botanicalName, ''),
    issueKey: ALLOWED_ISSUES.indexOf(parsed.issueKey) !== -1 ? parsed.issueKey : 'overwatering',
    issueTitle: cleanString(parsed.issueTitle, ''),
    urgency: ALLOWED_SEVERITIES.indexOf(parsed.urgency) !== -1 ? parsed.urgency : 'medium',
    summary: cleanString(parsed.summary, ''),
    petSafe: petSafe,
    petSafeCats: petSafeCats,
    petSafeDogs: petSafeDogs,
    toxicityNote: cleanString(parsed.toxicityNote, ''),
    rescueSteps: normalizeSteps(parsed.rescueSteps),
  };
}

export default {
  async fetch(request, env) {
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (method !== 'POST') {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are accepted.' },
        405,
        { Allow: 'POST, OPTIONS' }
      );
    }

    const authResult = await authorizeRequest(request, env);
    if (!authResult.ok) {
      return jsonResponse(
        {
          status: 'ERROR',
          errorCode: authResult.errorCode || 'UNAUTHORIZED',
          message: authResult.message || 'Unauthorized request.',
        },
        authResult.status || 401
      );
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'RATE_LIMITED', message: 'Too many requests. Please try again shortly.' },
        429,
        { 'Retry-After': String(rate.retryAfterSec) }
      );
    }

    const contentLengthHeader = request.headers.get('Content-Length');
    if (contentLengthHeader) {
      const parsedLength = Number(contentLengthHeader);
      if (isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
        return jsonResponse(
          { status: 'ERROR', errorCode: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 4 MB limit.' },
          413
        );
      }
    }

    const apiKey = env && typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';
    if (!apiKey) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'MISSING_SERVER_KEY', message: 'Server AI key is not configured.' },
        502
      );
    }

    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch (_err) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'BAD_REQUEST', message: 'Could not read request body.' },
        400
      );
    }

    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds 4 MB limit.' },
        413
      );
    }

    let input = null;
    try {
      input = JSON.parse(rawBody);
    } catch (_err) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
        400
      );
    }

    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_BODY', message: 'Expected a JSON object.' },
        400
      );
    }

    const mode = input.mode === 'identify' || input.mode === 'diagnose' ? input.mode : null;
    if (!mode) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_MODE', message: 'mode must be identify or diagnose.' },
        400
      );
    }

    const language = ALLOWED_LANGUAGES.indexOf(input.language) !== -1 ? input.language : 'en';
    const imageBase64 = sanitizeImageBase64(input.imageBase64);
    if (!imageBase64) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_IMAGE', message: 'A valid base64 image is required.' },
        400
      );
    }

    const mimeType = ALLOWED_MIME_TYPES.indexOf(input.mimeType) !== -1 ? input.mimeType : 'image/jpeg';
    const soil = ALLOWED_SOILS.indexOf(input.soil) !== -1 ? input.soil : 'slightly_moist';
    const light = ALLOWED_LIGHTS.indexOf(input.light) !== -1 ? input.light : 'bright_indirect';

    const promptText = mode === 'identify'
      ? buildIdentifyPrompt(language)
      : buildDiagnosePrompt(language, soil, light);
    const responseSchema = mode === 'identify' ? IDENTIFY_SCHEMA : DIAGNOSE_SCHEMA;

    const userParts = imageBase64
      ? [{ text: promptText }, { inlineData: { mimeType: mimeType, data: imageBase64 } }]
      : [{ text: promptText }];

    const modelName = env && typeof env.GEMINI_MODEL === 'string' && env.GEMINI_MODEL.trim().length > 0
      ? env.GEMINI_MODEL.trim()
      : DEFAULT_MODEL;
    const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(modelName) + ':generateContent';

    const controller = new AbortController();
    const timeoutId = setTimeout(function () {
      controller.abort();
    }, UPSTREAM_TIMEOUT_MS);

    let upstreamRes = null;
    try {
      upstreamRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_INSTRUCTION }],
          },
          contents: [
            {
              role: 'user',
              parts: userParts,
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: responseSchema,
            temperature: 0.2,
          },
        }),
      });
    } catch (_err) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'UPSTREAM_ERROR', message: 'Could not reach AI provider.' },
        502
      );
    } finally {
      clearTimeout(timeoutId);
    }

    if (upstreamRes.status === 429) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'RATE_LIMITED', message: 'AI provider rate limit reached. Please retry soon.' },
        429
      );
    }

    if (!upstreamRes.ok) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'UPSTREAM_ERROR', message: 'AI provider returned HTTP ' + upstreamRes.status },
        502
      );
    }

    let upstreamJson = null;
    try {
      upstreamJson = await upstreamRes.json();
    } catch (_err) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_AI_RESPONSE', message: 'AI provider returned malformed JSON.' },
        502
      );
    }

    const candidates = upstreamJson && Array.isArray(upstreamJson.candidates) ? upstreamJson.candidates : [];
    const firstParts = candidates[0] && candidates[0].content && Array.isArray(candidates[0].content.parts)
      ? candidates[0].content.parts
      : [];
    const rawText = firstParts[0] && typeof firstParts[0].text === 'string' ? firstParts[0].text : '';
    const parsed = extractJsonObject(rawText);
    const normalized = normalizeModelOutput(parsed, mode, language);

    if (!normalized) {
      return jsonResponse(
        { status: 'ERROR', errorCode: 'INVALID_AI_RESPONSE', message: 'AI response failed schema validation.' },
        502
      );
    }

    return jsonResponse(normalized, 200);
  },
};
