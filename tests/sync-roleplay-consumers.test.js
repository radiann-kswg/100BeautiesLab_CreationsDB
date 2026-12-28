/**
 * [sync-roleplay-consumers.test.js] - tools/sync-roleplay-consumers.mjs の変換純関数テスト
 * @description
 *   下流リポジトリの写し（SOUL.md 等）を正本へ追従させる変換を合成入力で検証する。
 *   character-block（キャラクター設定ブロックの置き換え・keep 節の位置保全）／
 *   sections（同名節の上書き・drop・差し込み・独自節の保持）／full（replace）／
 *   改行コードと先頭・末尾の体裁の保持、対応表（roleplay-consumers.json）の整合を確かめる。
 *   変換のテストはファイル I/O・git を使わない（対応表の正本パスの実在確認のみファイルを見る）。
 *   run() の post の再試行と notify の判定（浅いクローンを含む）だけは、
 *   OS の一時フォルダに作った合成リポジトリで確かめる。
 */
import { describe, it, expect } from "vitest";
import {
  readFileSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import {
  run,
  mergeManifests,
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

  it("keep の節は子見出しごと残し、並びも保つ（冪等）", () => {
    const withChildren = target.replace(
      "# 写し独自の H1",
      md(
        "### 写し独自の子ルール",
        "",
        "- 子の本文",
        "",
        "#### 写し独自の孫ルール",
        "",
        "- 孫の本文",
        "",
        "# 写し独自の H1",
      ),
    );
    expect(withChildren).toContain("### 写し独自の子ルール");
    const opt = { keep: ["## 応答スタイルの固定ルール"] };
    const out = syncCharacterBlock(withChildren, SOURCE, opt);
    const heads = out.split("\n").filter((l) => l.startsWith("#"));
    expect(heads).toEqual([
      "# 命令文",
      "# あなたが演じる「X」というキャラクターについて",
      "## 「X」の概要",
      "## 「X」の口調",
      "### 「X」の口調の例",
      "## 応答スタイルの固定ルール",
      "### 写し独自の子ルール",
      "#### 写し独自の孫ルール",
      "# 写し独自の H1",
    ]);
    expect(out).toContain("- 子の本文");
    expect(out).toContain("- 孫の本文");
    expect(syncCharacterBlock(out, SOURCE, opt)).toBe(out);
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

  it("写しの節末尾の区切り線（---）を、上書き・削除・差し込みのあとも同じ境目に保つ", () => {
    const ruled = md(
      "# キャラクター正本 — X",
      "",
      "## 「X」の概要",
      "",
      "- 古い概要",
      "",
      "## 「X」の性格",
      "",
      "- 古い性格",
      "",
      "---",
      "",
      "## 「X」のキャラクター設定について",
      "",
      "- URL",
      "",
    );
    const source = md(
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
      "---",
      "",
    );
    const out = syncSections(ruled, source, { drop: ["## 「X」の性格"] });
    expect(out).toBe(
      md(
        "# キャラクター正本 — X",
        "",
        "## 「X」の概要",
        "",
        "- 新しい概要",
        "",
        "## 「X」の口調",
        "",
        "- 新しい口調",
        "",
        "---",
        "",
        "## 「X」のキャラクター設定について",
        "",
        "- URL",
      ),
    );
    expect(syncSections(out, source, { drop: ["## 「X」の性格"] })).toBe(out);
  });

  it("上書きした節の末尾の区切り線を残し、正本の区切り線は持ち込まない", () => {
    const ruled = md(
      "## 「X」の概要",
      "",
      "- 古い概要",
      "",
      "---",
      "",
      "## 「X」のキャラクター設定について",
      "",
      "- URL",
    );
    const out = syncSections(
      ruled,
      SOURCE.replace("- 新しい口調", "- 新しい口調\n\n***"),
    );
    expect(out.match(/^---$/gm)).toHaveLength(1);
    expect(out).not.toMatch(/^\*\*\*$/m);
    // 差し込んだ節は区切り線の手前（キャラクター設定の側）に入る
    expect(out.indexOf("- 「新しい例」")).toBeLessThan(out.indexOf("---"));
    expect(out.indexOf("---")).toBeLessThan(
      out.indexOf("## 「X」のキャラクター設定について"),
    );
  });

  it("空白だけの行や記号間に空白がある区切り線も扱う", () => {
    const target = md(
      "## 「X」の概要",
      "",
      "- 古い概要",
      "",
      "- - -",
      "  ",
      "## Links",
      "URL",
    );
    const source = SOURCE.replace("- 新しい概要", "- 新しい概要\n\n***\n \n");
    const out = syncSections(target, source);
    expect(out).toContain("- - -\n\n## Links");
    expect(out).not.toContain("***");
    expect(syncSections(out, source)).toBe(out);
  });

  it("削除する節の区切り線を、先頭でも直前の節に区切り線がある場合でも残す", () => {
    const target = md(
      "## Drop first",
      "---",
      "",
      "## 「X」の概要",
      "",
      "old",
      "",
      "***",
      "",
      "## Drop later",
      "___",
      "",
      "## Links",
      "URL",
    );
    const options = { drop: ["## Drop first", "## Drop later"] };
    const out = syncSections(target, SOURCE, options);
    expect(out.startsWith("---\n\n## 「X」の概要")).toBe(true);
    expect(out).toContain("***\n\n___\n\n## Links");
    expect(out).not.toContain("## Drop");
    expect(syncSections(out, SOURCE, options)).toBe(out);
  });

  it("Setext 見出しの下線やコード中の記号列を区切り線として移動しない", () => {
    const source = SOURCE.replace(
      "- 新しい概要",
      "- 新しい概要\n\n    value\n    ---",
    );
    const target = md(
      "## 「X」の概要",
      "old",
      "",
      "## Links",
      "",
      "Local heading",
      "---",
    );
    expect(syncSections(target, source)).toContain("    value\n    ---");
    expect(syncSections(target, source)).toContain("Local heading\n---");

    const fenced = md("## Links", "", "```text", "", "***");
    expect(syncSections(fenced, SOURCE)).toContain(
      "## Links\n\n```text\n\n***\n\n",
    );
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

describe("run の post", () => {
  it("写しが一致済みでも --write なら post を実行する（前回 post だけ失敗した後の再試行）", () => {
    const root = mkdtempSync(join(tmpdir(), "rp-consumers-"));
    try {
      const dbRoot = join(root, "db");
      const repo = join(root, "Consumer");
      mkdirSync(dbRoot);
      mkdirSync(repo);
      writeFileSync(join(dbRoot, "source.md"), "# 正本\n\n本文\n", "utf8");
      writeFileSync(join(repo, "SOUL.md"), "# 正本\n\n本文\n", "utf8");
      // post は実行のたびに印を残すだけの小さなスクリプト
      writeFileSync(
        join(repo, "post.cjs"),
        'require("node:fs").appendFileSync("post.log", "ran\\n");\n',
        "utf8",
      );
      const manifest = {
        sources: { src: "source.md" },
        consumers: [
          {
            repo: "owner/Consumer",
            base: "develop",
            post: "node post.cjs",
            targets: [{ path: "SOUL.md", source: "src", mode: "full" }],
          },
        ],
      };
      const ctx = { dbRoot, root, repos: null };

      const dry = run(manifest, { ...ctx, write: false });
      expect(dry.map((r) => r.status)).toEqual(["ok"]);
      expect(existsSync(join(repo, "post.log"))).toBe(false);

      const wet = run(manifest, { ...ctx, write: true });
      expect(wet.map((r) => r.status)).toEqual(["ok"]);
      expect(readFileSync(join(repo, "post.log"), "utf8")).toBe("ran\n");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("post が失敗したらエラーの行を返す", () => {
    const root = mkdtempSync(join(tmpdir(), "rp-consumers-"));
    try {
      const dbRoot = join(root, "db");
      const repo = join(root, "Consumer");
      mkdirSync(dbRoot);
      mkdirSync(repo);
      writeFileSync(join(dbRoot, "source.md"), "# 正本\n", "utf8");
      writeFileSync(join(repo, "SOUL.md"), "# 古い写し\n", "utf8");
      writeFileSync(join(repo, "post.cjs"), "process.exit(3);\n", "utf8");
      const manifest = {
        sources: { src: "source.md" },
        consumers: [
          {
            repo: "owner/Consumer",
            base: "develop",
            post: "node post.cjs",
            targets: [{ path: "SOUL.md", source: "src", mode: "full" }],
          },
        ],
      };
      const rows = run(manifest, { dbRoot, root, repos: null, write: true });
      expect(rows.map((r) => r.status)).toEqual(["written", "error"]);
      expect(rows[1].error).toContain("post 失敗");
      // 写しは書き込み済みなので、次の実行は「一致」でも post をやり直す
      const again = run(manifest, { dbRoot, root, repos: null, write: true });
      expect(again.map((r) => r.status)).toEqual(["ok", "error"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("paths に載ったリポジトリは root ではなくその場所を見る", () => {
    const root = mkdtempSync(join(tmpdir(), "rp-consumers-"));
    try {
      const dbRoot = join(root, "db");
      const repo = join(root, "elsewhere", "moved-clone");
      mkdirSync(dbRoot);
      mkdirSync(repo, { recursive: true });
      writeFileSync(join(dbRoot, "source.md"), "# 正本\n", "utf8");
      writeFileSync(join(repo, "SOUL.md"), "# 正本\n", "utf8");
      const manifest = {
        sources: { src: "source.md" },
        consumers: [
          {
            repo: "owner/Consumer",
            base: "develop",
            targets: [{ path: "SOUL.md", source: "src", mode: "full" }],
          },
        ],
      };
      const ctx = { dbRoot, root, repos: null, write: false };
      expect(run(manifest, ctx).map((r) => r.status)).toEqual(["repo-missing"]);
      const moved = run(manifest, { ...ctx, paths: { Consumer: repo } });
      expect(moved.map((r) => r.status)).toEqual(["ok"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("run の notify", () => {
  /** 日時を固定してコミットする（%ct の比較を決めるため） */
  const commit = (cwd, file, body, date) => {
    writeFileSync(join(cwd, file), body, "utf8");
    const env = {
      ...process.env,
      GIT_AUTHOR_DATE: date,
      GIT_COMMITTER_DATE: date,
    };
    const git = (args) =>
      execFileSync(
        "git",
        [
          "-c",
          "user.name=test",
          "-c",
          "user.email=test@example.invalid",
          "-c",
          "commit.gpgsign=false",
          ...args,
        ],
        { cwd, env, stdio: "ignore" },
      );
    git(["add", file]);
    git(["commit", "-q", "-m", file]);
  };

  // 実際の Git で複数のコミットと浅いクローンを作るため、Windows の並列実行では既定の 5 秒を超える。
  it("正本の更新が写しより新しければ要確認、浅いクローンでは判定できない", { timeout: 20_000 }, () => {
    const root = mkdtempSync(join(tmpdir(), "rp-consumers-"));
    try {
      const dbRoot = join(root, "db");
      const repo = join(root, "Consumer");
      for (const d of [dbRoot, repo]) {
        mkdirSync(d);
        execFileSync("git", ["init", "-q"], { cwd: d, stdio: "ignore" });
      }
      commit(dbRoot, "source.md", "# 正本\n", "2026-01-01T00:00:00Z");
      commit(dbRoot, "other.txt", "別の変更\n", "2026-03-01T00:00:00Z");
      commit(repo, "SOUL.md", "# 要約した写し\n", "2026-02-01T00:00:00Z");
      const manifest = {
        sources: { src: "source.md" },
        consumers: [
          {
            repo: "owner/Consumer",
            base: "develop",
            targets: [{ path: "SOUL.md", source: "src", mode: "notify" }],
          },
        ],
      };
      const status = (db) =>
        run(manifest, { dbRoot: db, root, repos: null, write: false }).map(
          (r) => r.status,
        );

      // 写しのほうが新しい
      expect(status(dbRoot)).toEqual(["ok"]);

      // 深さ 1 のクローンでは、正本の最終コミットが切れ目（3/1 の別の変更）に見える
      const shallow = join(root, "db-shallow");
      execFileSync(
        "git",
        ["clone", "-q", "--depth", "1", `file://${dbRoot}`, shallow],
        { stdio: "ignore" },
      );
      expect(status(shallow)).toEqual(["unknown"]);

      // 正本を更新すると要確認
      commit(dbRoot, "source.md", "# 新しい正本\n", "2026-04-01T00:00:00Z");
      expect(status(dbRoot)).toEqual(["stale"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("mergeManifests", () => {
  const base = {
    sources: { a: "a.md" },
    consumers: [{ repo: "o/A", targets: [{ path: "SOUL.md", source: "a" }] }],
  };
  const extra = {
    sources: { b: "b.md" },
    consumers: [{ repo: "o/B", targets: [{ path: "SOUL.md", source: "b" }] }],
  };

  it("追加の対応表の正本と写しを足す", () => {
    const merged = mergeManifests(base, [extra]);
    expect(merged.sources).toEqual({ a: "a.md", b: "b.md" });
    expect(merged.consumers.map((c) => c.repo)).toEqual(["o/A", "o/B"]);
  });

  it("正本キーの衝突と写しの二重指定はエラー", () => {
    expect(() => mergeManifests(base, [{ sources: { a: "x.md" } }])).toThrow(
      "正本キー",
    );
    expect(() => mergeManifests(base, [extra, extra])).toThrow("二重");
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
