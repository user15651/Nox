"use strict";

const CONFIG = {
  displayName: "irrealism",
  signature: "@sockrfj",
  signatureUrl: "https://x.com/sockrfj",
  scriptName: "terminal",
  translationModel: "mistral-small-latest",
  mistralApiKey: "",
  maxTitleLength: 72,
  refreshIntervalMinutes: 5,
  maxNews: {
    small: 1,
    medium: 2,
    large: 4,
    extraLarge: 7
  },
  values: [
    "air liquide",
    "asml",
    "pasqal",
    "stmicroelectronics",
    "netflix",
    "tesla",
    "reddit",
    "spacex"
  ],
  colors: {
    black: "#000000",
    amber: "#F8AE3C",
    text: "#F6F6F4",
    gold: "#A4894A",
    green: "#74FB5F",
    red: "#FB5147",
    lightBlue: "#7FB0FF",
    blue: "#1D3C91",
    rowOdd: "#141414",
    rowEven: "#050505",
    crypto: "#0A0A0A"
  },
  feeds: [
    { name: "BBG", url: "https://www.bloomberg.com/feeds/markets/news.rss" },
    { name: "FT", url: "https://www.ft.com/markets?format=rss" },
    { name: "MW", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories" },
    { name: "MW", url: "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain" },
    { name: "NYT", url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml" },
    { name: "INV", url: "https://fr.investing.com/rss/news.rss" },
    { name: "BFM", url: "https://www.bfmtv.com/rss/economie/" }
  ],
  bingQueries: [
    "site:cnbc.com stocks",
    "site:reuters.com stocks",
    "site:finance.yahoo.com stocks",
    "site:barrons.com",
    "SpaceX",
    "Federal Reserve",
    "(site:bbc.com OR site:theguardian.com) markets economy",
    "(site:handelsblatt.com OR site:ilsole24ore.com)",
    "(site:economist.com OR site:euronews.com) business",
    "(site:asia.nikkei.com OR site:japantimes.co.jp) business",
    "site:scmp.com economy",
    "(site:straitstimes.com OR site:channelnewsasia.com) business",
    "site:caixinglobal.com",
    "(site:en.yna.co.kr OR site:koreaherald.com OR site:economictimes.indiatimes.com) economy"
  ],
  cryptos: ["BTC", "ETH", "SOL"]
};

const VALUE_ALIASES = {
  "air liquide": ["air liquide", "airliquide"],
  asml: ["asml", "asml holding"],
  pasqal: ["pasqal"],
  stmicroelectronics: ["stmicroelectronics", "stmielectronics", "st microelectronics", "stm"],
  netflix: ["netflix"],
  tesla: ["tesla"],
  reddit: ["reddit"],
  spacex: ["spacex", "space x"]
};

const FRENCH_STOPWORDS = [
  "le", "la", "les", "des", "du", "de", "un", "une", "et", "ou", "sur", "pour",
  "avec", "dans", "aux", "au", "est", "sont", "que", "qui", "pas", "plus", "tres",
  "apres", "avant", "mais", "si", "ce", "cette", "son", "sa", "ses", "entre", "chez",
  "sans", "sous", "vers", "par", "en", "au", "aux", "du", "des"
];

const SOURCE_BY_DOMAIN = {
  "cnbc.com": "CNBC",
  "reuters.com": "REU",
  "finance.yahoo.com": "YHOO",
  "barrons.com": "BARR",
  "bbc.com": "BBC",
  "theguardian.com": "GUARD",
  "handelsblatt.com": "HB",
  "ilsole24ore.com": "SOLE",
  "economist.com": "ECON",
  "euronews.com": "EURONEWS",
  "asia.nikkei.com": "NIKKEI",
  "japantimes.co.jp": "JT",
  "scmp.com": "SCMP",
  "straitstimes.com": "ST",
  "channelnewsasia.com": "CNA",
  "caixinglobal.com": "CAXIN",
  "en.yna.co.kr": "YONHAP",
  "koreaherald.com": "KH",
  "economictimes.indiatimes.com": "ET"
};

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function decodeXml(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(parseInt(code, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function stripHtml(value) {
  const withoutCdata = String(value || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  return decodeXml(withoutCdata.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractBlocks(xml, tag) {
  const blocks = [];
  const regex = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tag + ">", "gi");
  let match;
  while ((match = regex.exec(xml)) !== null) {
    blocks.push(match[1]);
  }
  return blocks;
}

function tagContent(block, tag) {
  const regex = new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tag + ">", "i");
  const match = regex.exec(block);
  return match ? match[1] : "";
}

function attributeContent(block, tag, attribute) {
  const regex = new RegExp("<" + tag + "\\b[^>]*\\b" + attribute + "=[\"']([^\"']+)[\"'][^>]*>", "i");
  const match = regex.exec(block);
  return match ? match[1] : "";
}

function sourceFromUrl(url) {
  const match = /^https?:\/\/([^\/]+)/i.exec(String(url || ""));
  if (!match) return "NEWS";
  const host = match[1].toLowerCase().replace(/^www\./, "");
  if (SOURCE_BY_DOMAIN[host]) return SOURCE_BY_DOMAIN[host];
  const parts = host.split(".");
  return (parts.length > 1 ? parts[parts.length - 2] : parts[0] || "NEWS").toUpperCase();
}

function parseRss(xml, feed) {
  const sourceType = feed.type || "rss";
  let blocks = extractBlocks(xml, "item");
  if (blocks.length === 0) blocks = extractBlocks(xml, "entry");
  const items = [];
  for (const block of blocks) {
    const title = stripHtml(tagContent(block, "title"));
    if (!title) continue;
    const link = decodeXml(tagContent(block, "link") || attributeContent(block, "link", "href"));
    const rawDate = tagContent(block, "pubDate") ||
      tagContent(block, "published") ||
      tagContent(block, "updated") ||
      tagContent(block, "dc:date") ||
      tagContent(block, "date");
    const itemSource = sourceType === "bing"
      ? stripHtml(tagContent(block, "source")) || sourceFromUrl(link)
      : feed.name;
    items.push({
      title,
      url: link,
      publishedAt: stripHtml(rawDate),
      source: itemSource || feed.name || "NEWS",
      sourceType
    });
  }
  return items;
}

function nthSunday(year, month, occurrence) {
  const first = new Date(Date.UTC(year, month, 1));
  const firstSunday = 1 + ((7 - first.getUTCDay()) % 7);
  return firstSunday + (occurrence - 1) * 7;
}

function californiaOffsetHours(date) {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 2, nthSunday(year, 2, 2), 10, 0, 0);
  const end = Date.UTC(year, 10, nthSunday(year, 10, 1), 9, 0, 0);
  return date.getTime() >= start && date.getTime() < end ? 7 : 8;
}

function parseDate(rawDate, sourceType) {
  if (!rawDate) return null;
  let date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return null;
  if (sourceType === "bing" && /GMT|UTC/i.test(String(rawDate))) {
    date = new Date(date.getTime() + californiaOffsetHours(date) * 60 * 60 * 1000);
  }
  return date;
}

function shortenTitle(value, maxLength) {
  const limit = maxLength || CONFIG.maxTitleLength;
  const title = stripHtml(value).replace(/\s+/g, " ").trim();
  if (title.length <= limit) return title;
  const truncated = title.slice(0, limit - 1);
  const lastSpace = truncated.lastIndexOf(" ");
  const base = lastSpace > limit * 0.6 ? truncated.slice(0, lastSpace) : truncated;
  return base.replace(/[\s,;:.!\-]+$/, "") + "…";
}

function isProbablyFrench(title) {
  if (/[àâçéèêëîïôûùüÿñœ]/i.test(title)) return true;
  const words = normalizeText(title).split(" ").filter(Boolean);
  const matches = words.filter(word => FRENCH_STOPWORDS.includes(word)).length;
  return matches >= 2 || (matches === 1 && words.length <= 12);
}

function isValueMentioned(title, values) {
  const normalizedTitle = normalizeText(title);
  const selectedValues = values || CONFIG.values;
  return selectedValues.some(value => {
    const aliases = VALUE_ALIASES[value] || [value];
    return aliases.some(alias => normalizedTitle.includes(normalizeText(alias)));
  });
}

function titlesAreSameEvent(first, second) {
  const a = normalizeText(first);
  const b = normalizeText(second);
  if (!a || !b) return false;
  if (a === b) return true;
  const tokensA = new Set(a.split(" ").filter(token => token.length > 2));
  const tokensB = new Set(b.split(" ").filter(token => token.length > 2));
  const union = new Set([...tokensA, ...tokensB]);
  if (union.size === 0) return false;
  let intersection = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection += 1;
  }
  return intersection / union.size >= 0.72;
}

function deduplicateItems(items, seen) {
  const seenTitles = new Set((seen || []).map(entry => {
    return typeof entry === "string" ? entry : entry.normalized;
  }).filter(Boolean));
  const sorted = [...items].sort((a, b) => a.timestamp - b.timestamp);
  const accepted = [];
  for (const item of sorted) {
    const normalizedTitle = item.normalizedTitle || normalizeText(item.title);
    if (seenTitles.has(normalizedTitle)) continue;
    if (accepted.some(other => titlesAreSameEvent(item.title, other.title))) continue;
    accepted.push(Object.assign({}, item, { normalizedTitle }));
  }
  return accepted.sort((a, b) => b.timestamp - a.timestamp);
}

function chunk(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index;
      index += 1;
      results[current] = await callback(items[current], current);
    }
  }
  const workers = [];
  for (let count = 0; count < Math.min(limit, items.length); count += 1) {
    workers.push(worker());
  }
  await Promise.all(workers);
  return results;
}

function bingUrl(query) {
  return "https://www.bing.com/news/search?q=" + encodeURIComponent(query) +
    "&format=rss&setlang=en-US&cc=US&qft=sortbydate%3D%221%22";
}

async function fetchFeed(feed) {
  const request = new Request(feed.url);
  request.timeoutInterval = 8;
  request.headers = {
    "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15",
    "Accept": "application/rss+xml, application/xml, text/xml"
  };
  const xml = await request.loadString();
  return parseRss(xml, feed);
}

async function fetchBing(query) {
  return fetchFeed({ name: "Bing", url: bingUrl(query), type: "bing" });
}

async function fetchAllFeeds(config) {
  const tasks = [];
  for (const feed of config.feeds) tasks.push(() => fetchFeed(feed));
  for (const query of config.bingQueries) tasks.push(() => fetchBing(query));
  const results = await mapLimit(tasks, 8, async task => {
    try {
      return await task();
    } catch (error) {
      return [];
    }
  });
  return results.reduce((all, items) => all.concat(items), []);
}

async function fetchJson(url) {
  const request = new Request(url);
  request.timeoutInterval = 8;
  request.headers = { "Accept": "application/json" };
  return request.loadJSON();
}

async function fetchCryptos(config) {
  const results = await mapLimit(config.cryptos, 3, async symbol => {
    try {
      const data = await fetchJson("https://api.exchange.coinbase.com/products/" + symbol + "-USD/stats");
      const price = Number(data.last !== undefined ? data.last : data.price);
      const open = Number(data.open !== undefined ? data.open : data.previousClose);
      if (!Number.isFinite(price)) return null;
      const change = Number.isFinite(open) && open !== 0 ? (price / open - 1) * 100 : null;
      return { symbol, price, change };
    } catch (error) {
      return null;
    }
  });
  return results.filter(Boolean);
}

async function translateWithMistral(items, config) {
  if (!config.mistralApiKey || items.length === 0) return [];
  const request = new Request("https://api.mistral.ai/v1/chat/completions");
  request.method = "POST";
  request.timeoutInterval = 30;
  request.headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer " + config.mistralApiKey
  };
  request.body = JSON.stringify({
    model: config.translationModel,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content: "Tu traduis des titres de presse financière en français naturel et court, sans inventer, en conservant les noms et chiffres exacts."
      },
      {
        role: "user",
        content: "Traduis chaque titre en 72 caractères maximum. Retourne uniquement un JSON objet de la forme {\"translations\":[{\"id\":0,\"title\":\"...\"}]}.\n" +
          JSON.stringify(items.map((item, index) => ({ id: index, title: item.title })))
      }
    ]
  });
  const response = await request.loadJSON();
  const content = response.choices && response.choices[0] && response.choices[0].message
    ? response.choices[0].message.content
    : "";
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    const match = /\{[\s\S]*\}/.exec(content);
    if (!match) return [];
    parsed = JSON.parse(match[0]);
  }
  const translations = Array.isArray(parsed) ? parsed : parsed.translations;
  if (!Array.isArray(translations)) return [];
  return translations
    .filter(entry => entry && entry.id !== undefined && entry.title)
    .map(entry => ({ id: Number(entry.id), title: String(entry.title) }));
}

async function prepareItems(rawItems, config, cache, translator) {
  const prepared = [];
  const toTranslate = [];
  const translations = {};
  const cachedTranslations = cache.translations || {};
  for (const item of rawItems) {
    const date = parseDate(item.publishedAt, item.sourceType);
    const base = Object.assign({}, item, {
      date,
      timestamp: date ? date.getTime() : 0
    });
    if (isProbablyFrench(item.title)) {
      prepared.push(Object.assign({}, base, { title: shortenTitle(item.title, config.maxTitleLength) }));
    } else if (cachedTranslations[item.title]) {
      prepared.push(Object.assign({}, base, {
        title: shortenTitle(cachedTranslations[item.title], config.maxTitleLength)
      }));
    } else {
      toTranslate.push(base);
    }
  }
  if (toTranslate.length > 0 && config.mistralApiKey) {
    for (const batch of chunk(toTranslate, 48)) {
      try {
        const batchTranslations = await translator(batch, config);
        const byId = new Map();
        for (const entry of batchTranslations) byId.set(Number(entry.id), entry.title);
        for (let index = 0; index < batch.length; index += 1) {
          const item = batch[index];
          const translated = byId.get(index);
          if (!translated) continue;
          const title = shortenTitle(translated, config.maxTitleLength);
          translations[item.title] = title;
          prepared.push(Object.assign({}, item, { title }));
        }
      } catch (error) {
      }
    }
  }
  const items = deduplicateItems(prepared, cache.seen || []).map(item => {
    return Object.assign({}, item, { valueMentioned: isValueMentioned(item.title, config.values) });
  });
  return { items, translations };
}

function maxNewsForFamily(family) {
  return CONFIG.maxNews[family] || CONFIG.maxNews.medium;
}

function formatTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0");
}

function formatPrice(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  const parts = number.toFixed(2).split(".");
  const integer = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return parts[1] === "00" ? integer + " $" : integer + "," + parts[1] + " $";
}

function formatChange(value) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  const rounded = Math.round(number * 10) / 10;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  return sign + Math.abs(rounded).toFixed(1).replace(".", ",");
}

function buildWidgetModel(items, cryptos, config, family, now) {
  const large = family === "large" || family === "extraLarge";
  return {
    family,
    large,
    clock: formatTime(now || new Date()),
    error: null,
    news: items.slice(0, maxNewsForFamily(family)).map(item => ({
      time: item.date ? formatTime(item.date) : "--:--",
      source: item.source || "NEWS",
      title: item.title,
      url: item.url,
      positive: Boolean(item.valueMentioned)
    })),
    cryptos: large ? cryptos.map(item => ({
      symbol: item.symbol,
      price: formatPrice(item.price),
      change: formatChange(item.change),
      positive: item.change === null || item.change === undefined || !Number.isFinite(Number(item.change))
        ? null
        : Number(item.change) >= 0
    })) : []
  };
}

function widgetColor(hex) {
  return new Color(hex);
}

function widgetFont(size, bold) {
  return bold ? Font.boldMonospaced(size) : Font.mediumMonospaced(size);
}

function addWidgetText(stack, text, options) {
  const settings = options || {};
  const node = stack.addText(String(text));
  node.textColor = widgetColor(settings.color || CONFIG.colors.text);
  node.font = widgetFont(settings.size || 13, settings.bold);
  if (settings.lineLimit) node.lineLimit = settings.lineLimit;
  if (settings.minimumScaleFactor) node.minimumScaleFactor = settings.minimumScaleFactor;
  if (settings.url) node.url = settings.url;
  if (settings.align === "right") node.rightAlignText();
  return node;
}

function addWidgetStack(parent, layout, background) {
  const stack = parent.addStack();
  stack.layout = layout;
  stack.spacing = 0;
  if (background) stack.backgroundColor = widgetColor(background);
  return stack;
}

function renderWidget(widget, model, config) {
  const colors = config.colors;
  widget.backgroundColor = widgetColor(colors.black);
  widget.cornerRadius = 22;
  const frame = addWidgetStack(widget, WidgetLayout.Vertical, colors.black);
  frame.cornerRadius = 22;
  frame.borderWidth = 3;
  frame.borderColor = widgetColor(colors.amber);

  const headerOuter = addWidgetStack(frame, WidgetLayout.Vertical, colors.amber);
  headerOuter.addSpacer(13);
  const header = addWidgetStack(headerOuter, WidgetLayout.Horizontal);
  header.centerAlignContent = true;
  header.addSpacer(10);
  if (model.large) {
    addWidgetText(header, config.signature, {
      color: colors.black,
      bold: true,
      size: 15,
      url: config.signatureUrl
    });
  } else {
    addWidgetText(header, config.displayName, { color: colors.black, bold: true, size: 15 });
  }
  header.addSpacer();
  addWidgetText(header, model.clock, { color: colors.black, bold: true, size: 13 });
  header.addSpacer(8);
  addWidgetText(header, "↻", {
    color: colors.black,
    bold: true,
    size: 16,
    url: "scriptable://run?name=" + config.scriptName
  });
  header.addSpacer(10);
  headerOuter.addSpacer(13);

  const sectionOuter = addWidgetStack(frame, WidgetLayout.Vertical, colors.blue);
  sectionOuter.addSpacer(7);
  const section = addWidgetStack(sectionOuter, WidgetLayout.Horizontal);
  section.centerAlignContent = true;
  section.addSpacer(10);
  addWidgetText(section, "1) FIL D'ACTUALITÉ", { color: "#FFFFFF", bold: true, size: 13 });
  section.addSpacer();
  addWidgetText(section, "‹  ›", { color: "#FFFFFF", size: 15 });
  section.addSpacer(10);
  sectionOuter.addSpacer(7);

  if (model.error) {
    const errorRow = addWidgetStack(frame, WidgetLayout.Vertical, colors.rowOdd);
    errorRow.addSpacer(14);
    addWidgetText(errorRow, model.error, { color: colors.gold, size: 13, lineLimit: 3 });
    errorRow.addSpacer(14);
  } else if (model.news.length === 0) {
    const emptyRow = addWidgetStack(frame, WidgetLayout.Vertical, colors.rowOdd);
    emptyRow.addSpacer(14);
    addWidgetText(emptyRow, "Aucune actualité nouvelle pour le moment.", { color: colors.gold, size: 13 });
    emptyRow.addSpacer(14);
  } else {
    model.news.forEach((item, index) => {
      const row = addWidgetStack(frame, WidgetLayout.Vertical, index % 2 === 0 ? colors.rowOdd : colors.rowEven);
      if (item.url) row.url = item.url;
      row.addSpacer(8);
      const meta = addWidgetStack(row, WidgetLayout.Horizontal);
      meta.centerAlignContent = true;
      meta.addSpacer(10);
      addWidgetText(meta, item.time, { color: colors.amber, bold: true, size: 12 });
      meta.addSpacer(8);
      addWidgetText(meta, item.source, { color: colors.lightBlue, bold: true, size: 11 });
      meta.addSpacer();
      meta.addSpacer(10);
      row.addSpacer(4);
      addWidgetText(row, item.title, {
        color: item.positive ? colors.green : colors.text,
        size: 13,
        lineLimit: 2,
        minimumScaleFactor: 0.8
      });
      row.addSpacer(8);
    });
  }

  if (model.cryptos.length > 0) {
    const divider = addWidgetStack(frame, WidgetLayout.Vertical, colors.amber);
    divider.addSpacer(2);
    const cryptoBar = addWidgetStack(frame, WidgetLayout.Horizontal, colors.crypto);
    cryptoBar.centerAlignContent = true;
    model.cryptos.forEach((item, index) => {
      if (index > 0) cryptoBar.addSpacer();
      const crypto = addWidgetStack(cryptoBar, WidgetLayout.Vertical);
      crypto.centerAlignContent = true;
      crypto.addSpacer(8);
      addWidgetText(crypto, item.symbol, { color: colors.gold, bold: true, size: 11 });
      crypto.addSpacer(2);
      addWidgetText(crypto, item.price, { color: colors.text, bold: true, size: 13 });
      crypto.addSpacer(2);
      addWidgetText(crypto, item.change, {
        color: item.positive === null ? colors.gold : item.positive ? colors.green : colors.red,
        bold: true,
        size: 11
      });
      crypto.addSpacer(8);
    });
    cryptoBar.addSpacer();
  }
}

function getWidgetFamily() {
  if (typeof args !== "undefined" && args && args.widgetFamily) return args.widgetFamily;
  return "medium";
}

function mergeConfig(base, override) {
  const merged = Object.assign({}, base, override || {});
  merged.colors = Object.assign({}, base.colors, override && override.colors ? override.colors : {});
  return merged;
}

function localFilePath(fileName) {
  const manager = FileManager.local();
  return manager.joinPath(manager.documentsDirectory(), fileName);
}

async function loadLocalConfig() {
  if (typeof FileManager === "undefined") return {};
  const path = localFilePath("terminal.config.json");
  const manager = FileManager.local();
  if (!manager.fileExists(path)) return {};
  return JSON.parse(manager.readString(path));
}

async function loadCache() {
  const empty = { seen: [], translations: {} };
  if (typeof FileManager === "undefined") return empty;
  const path = localFilePath("terminal.cache.json");
  const manager = FileManager.local();
  if (!manager.fileExists(path)) return empty;
  try {
    return JSON.parse(manager.readString(path));
  } catch (error) {
    return empty;
  }
}

async function saveCache(cache) {
  if (typeof FileManager === "undefined") return;
  const manager = FileManager.local();
  manager.writeString(localFilePath("terminal.cache.json"), JSON.stringify(cache));
}

async function updateCache(cache, translations, selectedItems) {
  const mergedTranslations = Object.assign({}, cache.translations || {}, translations || {});
  const translationKeys = Object.keys(mergedTranslations).slice(-200);
  cache.translations = {};
  for (const key of translationKeys) cache.translations[key] = mergedTranslations[key];
  const seen = new Map();
  for (const entry of cache.seen || []) {
    const normalized = typeof entry === "string" ? entry : entry.normalized;
    if (normalized) seen.set(normalized, typeof entry === "string" ? 0 : entry.timestamp || 0);
  }
  for (const item of selectedItems) {
    seen.set(item.normalizedTitle, Date.now());
  }
  cache.seen = Array.from(seen.entries())
    .map(([normalized, timestamp]) => ({ normalized, timestamp }))
    .slice(-500);
  await saveCache(cache);
}

function renderFallbackWidget(widget, message) {
  widget.backgroundColor = new Color(CONFIG.colors.black);
  const text = widget.addText(message);
  text.textColor = new Color(CONFIG.colors.text);
  text.font = Font.system(13);
  text.lineLimit = 4;
}

async function main() {
  const family = getWidgetFamily();
  let widget = new ListWidget();
  renderFallbackWidget(widget, "Chargement des actualités…");
  Script.setWidget(widget);
  let config = CONFIG;
  try {
    config = mergeConfig(CONFIG, await loadLocalConfig());
    const cache = await loadCache();
    const results = await Promise.all([fetchAllFeeds(config), fetchCryptos(config)]);
    const prepared = await prepareItems(results[0], config, cache, translateWithMistral);
    const selected = prepared.items.slice(0, maxNewsForFamily(family));
    const model = buildWidgetModel(selected, results[1], config, family, new Date());
    renderWidget(widget, model, config);
    await updateCache(cache, prepared.translations, selected);
  } catch (error) {
    widget = new ListWidget();
    const model = buildWidgetModel([], [], config, family, new Date());
    model.error = "Actualités indisponibles. Vérifie la connexion puis actualise le widget.";
    try {
      renderWidget(widget, model, config);
    } catch (renderError) {
      renderFallbackWidget(widget, model.error);
    }
  }
  try {
    widget.refreshAfterDate = new Date(Date.now() + config.refreshIntervalMinutes * 60 * 1000);
  } catch (error) {
  }
  Script.setWidget(widget);
  Script.complete();
}

if (typeof Script !== "undefined" && typeof ListWidget !== "undefined") {
  try {
    await main();
  } catch (error) {
    try {
      const widget = new ListWidget();
      renderFallbackWidget(widget, "Actualités indisponibles. Ouvre le script dans Scriptable pour réessayer.");
      Script.setWidget(widget);
    } catch (fallbackError) {
    }
    Script.complete();
  }
} else if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    CONFIG,
    normalizeText,
    decodeXml,
    stripHtml,
    parseRss,
    californiaOffsetHours,
    parseDate,
    shortenTitle,
    isProbablyFrench,
    isValueMentioned,
    titlesAreSameEvent,
    deduplicateItems,
    mapLimit,
    bingUrl,
    prepareItems,
    maxNewsForFamily,
    formatTime,
    formatPrice,
    formatChange,
    buildWidgetModel,
    renderWidget,
    renderFallbackWidget,
    mergeConfig,
    updateCache
  };
}
