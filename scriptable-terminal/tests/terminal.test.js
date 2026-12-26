"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const source = fs.readFileSync(require.resolve("../terminal.js"), "utf8")
  .replace("await main();", "main();");
const moduleUnderTest = { exports: {} };
const evaluate = vm.runInThisContext("(function (module, exports) {\n" + source + "\n})");
evaluate(moduleUnderTest, moduleUnderTest.exports);
const terminal = moduleUnderTest.exports;

test("normalizeText ignore la casse, les accents et la ponctuation", () => {
  assert.equal(terminal.normalizeText("  STMicro-électronics, Inc. "), "stmicro electronics inc");
});

test("isValueMentioned reconnaît les valeurs et leurs alias", () => {
  const values = terminal.CONFIG.values;
  assert.equal(terminal.isValueMentioned("STMicroelectronics recule après ses résultats", values), true);
  assert.equal(terminal.isValueMentioned("SpaceX pose Starship", values), true);
  assert.equal(terminal.isValueMentioned("Air Liquide publie ses comptes", values), true);
  assert.equal(terminal.isValueMentioned("L'or recule pour une troisième séance", values), false);
});

test("shortenTitle respecte la limite de 72 caractères", () => {
  const title = "Un titre financier beaucoup trop long qui doit être raccourci sans dépasser la limite autorisée par le widget";
  const shortened = terminal.shortenTitle(title, 72);
  assert.ok(shortened.length <= 72);
  assert.ok(shortened.endsWith("…"));
});

test("parseRss lit les titres CDATA, les liens et les dates", () => {
  const xml = `<?xml version="1.0"?><rss><channel><item>
    <title><![CDATA[SpaceX & SpaceX]]></title>
    <link>https://example.com/article?x=1&amp;y=2</link>
    <pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate>
  </item></channel></rss>`;
  const items = terminal.parseRss(xml, { name: "BBG", type: "rss" });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "SpaceX & SpaceX");
  assert.equal(items[0].url, "https://example.com/article?x=1&y=2");
  assert.equal(items[0].source, "BBG");
  assert.equal(items[0].publishedAt, "Mon, 01 Jan 2024 10:00:00 GMT");
});

test("parseRss lit les entrées Atom", () => {
  const xml = `<feed><entry>
    <title>Actualité <b>économique</b></title>
    <link href="https://example.com/atom"/>
    <updated>2024-01-01T10:00:00Z</updated>
  </entry></feed>`;
  const items = terminal.parseRss(xml, { name: "FT", type: "rss" });
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Actualité économique");
  assert.equal(items[0].url, "https://example.com/atom");
});

test("parseDate corrige l heure de Californie fournie par Bing", () => {
  const winter = terminal.parseDate("Mon, 01 Jan 2024 10:00:00 GMT", "bing");
  const summer = terminal.parseDate("Mon, 01 Jul 2024 10:00:00 GMT", "bing");
  const rss = terminal.parseDate("Mon, 01 Jan 2024 10:00:00 GMT", "rss");
  assert.equal(winter.toISOString(), "2024-01-01T18:00:00.000Z");
  assert.equal(summer.toISOString(), "2024-07-01T17:00:00.000Z");
  assert.equal(rss.toISOString(), "2024-01-01T10:00:00.000Z");
});

test("deduplicateItems conserve la première publication et filtre les titres vus", () => {
  const items = [
    { title: "Nvidia recule", url: "nouveau", timestamp: 200 },
    { title: "Nvidia recule", url: "premier", timestamp: 100 },
    { title: "Autre actualité", url: "autre", timestamp: 300 }
  ];
  const result = terminal.deduplicateItems(items, []);
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "Autre actualité");
  assert.equal(result[1].url, "premier");
  const seen = [terminal.normalizeText("Autre actualité")];
  assert.equal(terminal.deduplicateItems(items, seen).length, 1);
});

test("prepareItems affiche les titres français et ignore les titres non traduits sans clé", async () => {
  const rawItems = [
    {
      title: "Nvidia : note abaissée",
      url: "https://example.com/fr",
      publishedAt: "Mon, 01 Jan 2024 10:00:00 GMT",
      source: "WSJ",
      sourceType: "rss"
    },
    {
      title: "Nvidia downgraded by analysts",
      url: "https://example.com/en",
      publishedAt: "Mon, 01 Jan 2024 11:00:00 GMT",
      source: "BBG",
      sourceType: "rss"
    }
  ];
  const result = await terminal.prepareItems(
    rawItems,
    terminal.CONFIG,
    { seen: [], translations: {} },
    async () => { throw new Error("translation unavailable"); }
  );
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, "Nvidia : note abaissée");
});

test("prepareItems utilise la traduction et signale les valeurs suivies", async () => {
  const rawItems = [{
    title: "ASML beats expectations",
    url: "https://example.com/asml",
    publishedAt: "Mon, 01 Jan 2024 10:00:00 GMT",
    source: "BBG",
    sourceType: "rss"
  }];
  const config = Object.assign({}, terminal.CONFIG, { mistralApiKey: "test-key" });
  const translator = async items => items.map((item, index) => ({
    id: index,
    title: "ASML dépasse les attentes"
  }));
  const result = await terminal.prepareItems(
    rawItems,
    config,
    { seen: [], translations: {} },
    translator
  );
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].title, "ASML dépasse les attentes");
  assert.equal(result.items[0].valueMentioned, true);
  assert.equal(result.translations["ASML beats expectations"], "ASML dépasse les attentes");
});

test("buildWidgetModel adapte le nombre de news et les cryptos au format", () => {
  const items = Array.from({ length: 7 }, (_, index) => ({
    title: "Actualité " + index,
    date: new Date(1000 + index),
    source: "BBG",
    url: "https://example.com/" + index,
    valueMentioned: false
  }));
  const cryptos = [{ symbol: "BTC", price: 45394, change: 1.7 }];
  const large = terminal.buildWidgetModel(items, cryptos, terminal.CONFIG, "large", new Date(0));
  const small = terminal.buildWidgetModel(items, cryptos, terminal.CONFIG, "small", new Date(0));
  assert.equal(large.news.length, 4);
  assert.equal(large.cryptos.length, 1);
  assert.equal(small.news.length, 1);
  assert.equal(small.cryptos.length, 0);
});

test("formatPrice et formatChange utilisent les conventions françaises", () => {
  assert.equal(terminal.formatPrice(45394), "45 394 $");
  assert.equal(terminal.formatPrice(57.98), "57,98 $");
  assert.equal(terminal.formatPrice(null), "—");
  assert.equal(terminal.formatChange(1.74), "+1,7");
  assert.equal(terminal.formatChange(-1.74), "-1,7");
  assert.equal(terminal.formatChange(null), "—");
});

test("mapLimit conserve l ordre des résultats", async () => {
  const result = await terminal.mapLimit([30, 10, 20], 2, async value => {
    await new Promise(resolve => setTimeout(resolve, value));
    return value * 2;
  });
  assert.deepEqual(result, [60, 20, 40]);
});

test("renderWidget construit l en-tête, les actualités et les cryptos", () => {
  class MockNode {
    constructor(text) {
      this.text = text;
      this.children = [];
    }
    addText(text) {
      const node = new MockNode(text);
      this.children.push(node);
      return node;
    }
    addSpacer(length) {
      this.children.push({ spacer: length });
    }
    rightAlignText() {
      this.aligned = true;
    }
  }
  class MockStack extends MockNode {
    addStack() {
      const node = new MockStack();
      this.children.push(node);
      return node;
    }
  }
  class MockListWidget extends MockStack {}
  const names = ["Color", "Font", "WidgetLayout"];
  const previous = names.map(name => [name, global[name]]);
  global.Color = class {
    constructor(hex) {
      this.hex = hex;
    }
  };
  global.Font = {
    boldMonospaced: size => ({ size, bold: true }),
    mediumMonospaced: size => ({ size, bold: false }),
    system: size => ({ size, bold: false })
  };
  global.WidgetLayout = { Vertical: "vertical", Horizontal: "horizontal" };
  try {
    const widget = new MockListWidget();
    const items = [{
      title: "SpaceX pose Starship",
      date: new Date(0),
      source: "BBG",
      url: "https://example.com/spacex",
      valueMentioned: true
    }];
    const cryptos = [{ symbol: "BTC", price: 45394, change: 1.7 }];
    const model = terminal.buildWidgetModel(items, cryptos, terminal.CONFIG, "large", new Date(0));
    terminal.renderWidget(widget, model, terminal.CONFIG);
    const texts = [];
    function collect(node) {
      if (node.text) texts.push(node.text);
      for (const child of node.children || []) collect(child);
    }
    collect(widget);
    assert.ok(texts.includes("@sockrfj"));
    assert.ok(texts.includes("1) FIL D'ACTUALITÉ"));
    assert.ok(texts.includes("SpaceX pose Starship"));
    assert.ok(texts.includes("BTC"));
    assert.ok(texts.includes("45 394 $"));
    const fallback = new MockListWidget();
    terminal.renderFallbackWidget(fallback, "Erreur de test");
    assert.equal(fallback.children[0].text, "Erreur de test");
  } finally {
    for (const [name, value] of previous) {
      if (value === undefined) delete global[name];
      else global[name] = value;
    }
  }
});
