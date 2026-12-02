/**
 * [sync-roleplay-consumers.test.js] - tools/sync-roleplay-consumers.mjs の変換純関数テスト
 * @description
 *   下流リポジトリの写し（SOUL.md 等）を正本へ追従させる変換を合成入力で検証する。
 *   character-block（キャラクター設定ブロックの置き換え・keep 節の位置保全）／
 *   sections（同名節の上書き・drop・差し込み・独自節の保持）／full（replace）／
 *   改行コードと先頭・末尾の体裁の保持、対応表（roleplay-consumers.json）の整合を確かめる。
 *   ファイル I/O・git は使わない（対応表の正本パスの実在確認のみファイルを見る）。
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  syncCharacterBlock,
  syncSections,
  planTarget,
  restoreEol,
  applyReplace,
  normalizeForCompare,
} from "../tools/sync-roleplay-consumers.mjs";

const md = (...lines) => lines.join("\n");

const SOURCE = md(
  "# 命令文",
  "",
  "正本の命令文",
  "",
  "# あなたが演じる「X」というキャラクターについて",
  "",
  "## 「X」の概要",
  "",
  "- 新しい概要",
  "",
  "## 「X」の口調",
  "",
  "- 新しい口調",
  "",
  "### 「X」の口調の例",
  "",
  "- 「新しい例」",
  "",
  "# userとの会話を行うにあたって",
  "",
  "正本の会話ルール",
  "",
);

describe("syncCharacterBlock", () => {
  const target = md(
    "# 命令文",
    "",
    "写し独自の命令文",
    "",
    "# あなたが演じる「X」というキャラクターについて",
    "",
    "## 「X」の概要",
    "",
    "- 古い概要",
    "",
    "## 「X」の性格",
    "",
    "- 古い性格",
    "",
    "## 「X」の口調",
    "",
    "- 古い口調",
    "",
    "## 応答スタイルの固定ルール",
    "",
    "- 写し独自",
    "",
    "### 「X」の口調の例",
    "",
    "- 「古い例」",
    "",
    "# 写し独自の H1",
    "",
    "残す",
    "",
  );

  it("ブロックだけを正本に置き換え、ブロック外は写しのまま残す", () => {
    const out = syncCharacterBlock(target, SOURCE);
    expect(out).toContain("写し独自の命令文");
    expect(out).not.toContain("正本の命令文");
    expect(out).toContain("# 写し独自の H1");
    expect(out).not.toContain("正本の会話ルール");
    expect(out).toContain("- 新しい概要");
    expect(out).not.toContain("古い");
  });

  it("正本に無い写しの節は既定で消える（性格など）", () => {
    const out = syncCharacterBlock(target, SOURCE);
    expect(out).not.toContain("## 「X」の性格");
    expect(out).not.toContain("## 応答スタイルの固定ルール");
  });

  it("keep の節は直前の節の後ろ（子見出しより前ではなく後ろ）へ戻す", () => {
    const out = syncCharacterBlock(target, SOURCE, {
      keep: ["## 応答スタイルの固定ルール"],
    });
    const heads = out.split("\n").filter((l) => l.startsWith("#"));
    expect(heads).toEqual([
      "# 命令文",
      "# あなたが演じる「X」というキャラクターについて",
      "## 「X」の概要",
      "## 「X」の口調",
      "### 「X」の口調の例",
      "## 応答スタイルの固定ルール",
      "# 写し独自の H1",
    ]);
    expect(out).toContain("- 写し独自");
  });

  it("キャラクター設定ブロックが無ければエラー", () => {
    expect(() => syncCharacterBlock("# 命令文\n\nx\n", SOURCE)).toThrow(
      /キャラクター設定ブロック/,
    );
  });

  it("同期済みの写しをもう一度通しても変わらない（冪等）", () => {
    const once = syncCharacterBlock(target, SOURCE, {
      keep: ["## 応答スタイルの固定ルール"],
    });
    const twice = syncCharacterBlock(once, SOURCE, {
      keep: ["## 応答スタイルの固定ルール"],
    });
    expect(twice).toBe(once);
  });
});

describe("syncSections", () => {
  const target = md(
    "# キャラクター正本 — X",
    "",
    "> 写しの注記",
    "",
    "## 声カード（Voice Card）",
    "",
    "| 項目 | 値 |",
    "| --- | --- |",
    "",
    "## 「X」の概要",
    "",
    "- 古い概要",
    "",
    "## 「X」の性格",
    "",
    "- 古い性格",
    "",
    "### 「X」の口調の例",
    "",
    "- 「古い例」",
    "",
    "## 「X」のキャラクター設定について",
    "",
    "- URL",
    "",
  );

  it("同名の節を上書きし、drop を消し、無い節を正本の順で差し込み、独自節は残す", () => {
    const out = syncSections(target, SOURCE, { drop: ["## 「X」の性格"] });
    const heads = out.split("\n").filter((l) => l.startsWith("#"));
    expect(heads).toEqual([
      "# キャラクター正本 — X",
      "## 声カード（Voice Card）",
      "## 「X」の概要",
      "## 「X」の口調",
      "### 「X」の口調の例",
      "## 「X」のキャラクター設定について",
    ]);
    expect(out).toContain("| 項目 | 値 |");
    expect(out).toContain("- 新しい概要");
    expect(out).toContain("- 「新しい例」");
    expect(out).not.toContain("古い");
    expect(out).toContain("- URL");
  });

  it("冪等", () => {
    const once = syncSections(target, SOURCE, { drop: ["## 「X」の性格"] });
    expect(syncSections(once, SOURCE, { drop: ["## 「X」の性格"] })).toBe(once);
  });
});

describe("planTarget", () => {
  it("full + replace で語句を置き換え、写しの先頭空行と末尾改行を保つ", () => {
    const source = "\n# 命令文\nこのGitHub Copilotで";
    const existing = "\n# 命令文\nこのAIエージェントで\n";
    const plan = planTarget(
      { mode: "full", replace: [["GitHub Copilot", "AIエージェント"]] },
      existing,
      source,
    );
    expect(plan.changed).toBe(false);
    expect(plan.next).toBe(existing);
  });

  it("差分があれば changed と節ごとの差分を返す", () => {
    const existing = SOURCE.replace("- 新しい口調", "- 古い口調");
    const plan = planTarget({ mode: "character-block" }, existing, SOURCE);
    expect(plan.changed).toBe(true);
    expect(plan.diff).toEqual([
      { heading: "## 「X」の口調", status: "updated" },
    ]);
  });

  it("CRLF の写しも改行コード差だけでは差分にしない", () => {
    const plan = planTarget(
      { mode: "character-block" },
      SOURCE.replace(/\n/g, "\r\n"),
      SOURCE,
    );
    expect(plan.changed).toBe(false);
  });

  it("未対応の mode はエラー", () => {
    expect(() => planTarget({ mode: "nope" }, SOURCE, SOURCE)).toThrow(
      /未対応/,
    );
  });
});

describe("補助関数", () => {
  it("restoreEol は写しが CRLF なら CRLF で返す", () => {
    expect(restoreEol("a\r\nb", "x\ny")).toBe("x\r\ny");
    expect(restoreEol("a\nb", "x\ny")).toBe("x\ny");
  });
  it("applyReplace はすべての出現を置き換える", () => {
    expect(applyReplace("A B A", [["A", "C"]])).toBe("C B C");
  });
  it("normalizeForCompare は行末空白と末尾空行を無視する", () => {
    expect(normalizeForCompare("a  \nb\n\n")).toBe(normalizeForCompare("a\nb"));
  });
});

describe("roleplay-consumers.json", () => {
  const root = resolve(__dirname, "..");
  const manifest = JSON.parse(
    readFileSync(resolve(root, "tools/roleplay-consumers.json"), "utf8"),
  );

  it("正本のパスがすべて実在する", () => {
    for (const [key, rel] of Object.entries(manifest.sources)) {
      expect(existsSync(resolve(root, rel)), `${key}: ${rel}`).toBe(true);
    }
  });

  it("各写しは既知の正本と mode を指し、ベースブランチを持つ", () => {
    const modes = new Set(["character-block", "sections", "full", "notify"]);
    for (const c of manifest.consumers) {
      expect(c.repo).toMatch(/^radiann-kswg\//);
      expect(typeof c.base).toBe("string");
      for (const t of c.targets) {
        expect(manifest.sources[t.source], `${c.repo}:${t.path}`).toBeTruthy();
        expect(modes.has(t.mode), `${c.repo}:${t.path} mode=${t.mode}`).toBe(
          true,
        );
      }
    }
  });
});
