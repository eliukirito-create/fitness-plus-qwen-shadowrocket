/*
 * Fitness+ Qwen subtitle translator for Shadowrocket.
 * Only WebVTT subtitle responses from Apple media hosts are processed.
 * The API key is supplied through the module's editable arguments.
 */

const CACHE_KEY = "fitness_plus_qwen_v1";
const CACHE_MAX_ITEMS = 16;
const MAX_CUES_PER_REQUEST = 28;
const MAX_BODY_LENGTH = 65536;
const API_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";

function log(message) {
  try { console.log("[Fitness+ Qwen] " + message); } catch (_) {}
}

function finish(body) {
  if (body === undefined || body === null) $done({});
  else $done({ body: body });
}

function readOptions() {
  try {
    if (typeof $argument === "string") return JSON.parse($argument || "{}");
    if ($argument && typeof $argument === "object") return $argument;
  } catch (_) {}
  return {};
}

function hashText(value) {
  const text = String(value || "");
  let a = 2166136261;
  let b = 2246822519;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 16777619) >>> 0;
    b = Math.imul(b ^ (code + i), 3266489917) >>> 0;
  }
  return a.toString(16) + b.toString(16) + ":" + text.length;
}

function readCache() {
  try {
    const stored = $persistentStore.read(CACHE_KEY);
    const parsed = stored ? JSON.parse(stored) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeCache(cache) {
  try {
    const keys = Object.keys(cache).sort(function (left, right) {
      return (cache[left].time || 0) - (cache[right].time || 0);
    });
    while (keys.length > CACHE_MAX_ITEMS) delete cache[keys.shift()];
    $persistentStore.write(JSON.stringify(cache), CACHE_KEY);
  } catch (_) {}
}

function decodeCueText(text) {
  return String(text || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseVtt(body) {
  const blocks = String(body || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const cues = [];
  for (let blockIndex = 0; blockIndex < blocks.length; blockIndex++) {
    const lines = blocks[blockIndex].split("\n");
    const timeLineIndex = lines.findIndex(function (line) { return line.indexOf("-->") !== -1; });
    if (timeLineIndex < 0 || timeLineIndex + 1 >= lines.length) continue;
    const source = decodeCueText(lines.slice(timeLineIndex + 1).join(" "));
    if (!source || !/[A-Za-z]/.test(source) || /[\u3400-\u9FFF]/.test(source)) continue;
    cues.push({ blockIndex: blockIndex, timeLineIndex: timeLineIndex, source: source });
    if (cues.length >= MAX_CUES_PER_REQUEST) break;
  }
  return { blocks: blocks, cues: cues };
}

function parseTranslations(raw, expectedCount) {
  let text = String(raw || "").trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const first = text.indexOf("[");
  const last = text.lastIndexOf("]");
  if (first < 0 || last < first) throw new Error("translation format");
  const values = JSON.parse(text.slice(first, last + 1));
  if (!Array.isArray(values) || values.length !== expectedCount) throw new Error("translation count");
  return values.map(function (value) {
    if (typeof value !== "string") throw new Error("translation item");
    return value.replace(/\s+/g, " ").trim();
  });
}

function buildBilingualVtt(parsed, translations, bilingual) {
  const replacementByBlock = {};
  parsed.cues.forEach(function (cue, index) {
    const translated = translations[index];
    if (!translated) return;
    replacementByBlock[cue.blockIndex] = { cue: cue, translated: translated };
  });

  const outputBlocks = parsed.blocks.map(function (block, blockIndex) {
    const replacement = replacementByBlock[blockIndex];
    if (!replacement) return block;
    const lines = block.split("\n");
    const start = replacement.cue.timeLineIndex + 1;
    if (bilingual) {
      lines.push(replacement.translated);
      return lines.join("\n");
    }
    return lines.slice(0, start).concat([replacement.translated]).join("\n");
  });
  return outputBlocks.join("\n\n").replace(/\n*$/, "\n");
}

function translate(texts, apiKey, model, callback) {
  const systemPrompt = [
    "你是 Apple Fitness+ 健身课程字幕译者。把输入英文翻译成简体中文。",
    "使用自然、简短、适合跟练时快速阅读的教练口吻。",
    "准确处理健身动作和训练术语，例如 squat=深蹲、lunge=弓步、plank=平板支撑、rep=次、set=组。",
    "保留数字、次数、左右方向、休息时长和原有语气；不要添加解释。",
    "输入是 JSON 字符串数组。只输出同长度、同顺序的 JSON 字符串数组，不要 Markdown。"
  ].join(" ");
  const requestBody = JSON.stringify({
    model: model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(texts) }
    ],
    temperature: 0.2,
    max_tokens: 1800
  });

  const request = {
    url: API_URL,
    method: "POST",
    headers: {
      "Authorization": "Bearer " + apiKey,
      "Content-Type": "application/json"
    },
    body: requestBody,
    timeout: 16000
  };

  $httpClient.post(request, function (error, response, data) {
    if (error || !response) {
      callback(new Error("network"));
      return;
    }
    const status = response.status || response.statusCode || 0;
    if (status < 200 || status >= 300) {
      log("API returned HTTP " + status);
      callback(new Error("api status"));
      return;
    }
    try {
      const result = JSON.parse(data || "{}");
      const content = result.choices && result.choices[0] && result.choices[0].message
        ? result.choices[0].message.content
        : "";
      callback(null, parseTranslations(content, texts.length));
    } catch (_) {
      callback(new Error("api response format"));
    }
  });
}

(function main() {
  const originalBody = (typeof $response !== "undefined" && $response && $response.body) || "";
  const requestUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
  if (!/\.(?:vtt|webvtt)(?:[?#]|$)/i.test(requestUrl) || !originalBody || originalBody.length > MAX_BODY_LENGTH) {
    finish();
    return;
  }

  const options = readOptions();
  const apiKey = String(options.api_key || "").trim();
  const model = String(options.model || "qwen3.7-flash").trim();
  const bilingual = String(options.bilingual === undefined ? "true" : options.bilingual).toLowerCase() !== "false";
  if (!apiKey || apiKey === "在此粘贴百炼APIKey") {
    log("API Key is not set; keeping the original subtitle");
    finish();
    return;
  }

  const parsed = parseVtt(originalBody);
  if (!parsed.cues.length) {
    finish();
    return;
  }

  const sourceSignature = hashText(originalBody);
  const cacheId = hashText(requestUrl + "\n" + model + "\n" + (bilingual ? "bi" : "zh"));
  const cache = readCache();
  const cached = cache[cacheId];
  if (cached && cached.source === sourceSignature && typeof cached.output === "string") {
    finish(cached.output);
    return;
  }

  const texts = parsed.cues.map(function (cue) { return cue.source; });
  translate(texts, apiKey, model, function (error, translations) {
    if (error || !translations) {
      log("translation failed; keeping the original subtitle");
      finish();
      return;
    }
    const output = buildBilingualVtt(parsed, translations, bilingual);
    cache[cacheId] = { source: sourceSignature, output: output, time: Date.now() };
    writeCache(cache);
    finish(output);
  });
})();
