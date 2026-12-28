#!/usr/bin/env node
/**
 * [sync-roleplay-consumers.mjs] - ロールプレイプロンプトの写し（下流リポジトリ）を正本へ追従させる
 *
 * @description
 *   各リポジトリの SOUL.md などは、本リポジトリのロールプレイプロンプト（正本）を写して作られている。
 *   写しには各プロジェクト向けに書き換えた節（命令文・役割・会話の進め方など）があるので、
 *   ファイル全体ではなく「キャラクター設定の部分」だけを正本に合わせる。
 *
 *   対応表は tools/roleplay-consumers.json。同期のしかた（mode）は次の 4 種類。
 *   - character-block … `# あなたが演じる「X」というキャラクターについて` から次の H1 までを正本で置き換える。
 *                        `keep` に挙げた写し独自の節は、子見出しごと元の位置（直前の節の後ろ）へ戻す
 *   - sections        … 正本のキャラクター部分の各節を、同じ見出しの写しの節へ上書きする。
 *                        写しに無い節は正本の並び順で差し込み、`drop` に挙げた節は消す（構成が独自の写し向け）
 *   - full            … ファイル全体を正本で置き換える（`replace` で語句の置換も可）
 *   - notify          … 書き換えない。正本の最終コミットが写しより新しければ「要確認」と報告する。
 *                        最終コミットを git の履歴で見るので、浅いクローンでは「判定できない」になる
 *
 *   ファイルの読み書きと git の参照は CLI 部分だけで行い、変換は純関数として export する（テスト用）。
 *   書き込みは `--write` を付けたときだけ。下流リポジトリのブランチ作成・コミット・PR は扱わない
 *   （定期タスクや人が行う）。
 *
 * @example
 *   node tools/sync-roleplay-consumers.mjs --root ..               # 差分の一覧（書き込みなし）
 *   node tools/sync-roleplay-consumers.mjs --root .. --repo NTsMedalGame --write
 *   node tools/sync-roleplay-consumers.mjs --root .. --check       # 差分があれば終了コード 1
 *   node tools/sync-roleplay-consumers.mjs --paths my-paths.json   # クローンの場所をリポジトリごとに指定
 *   node tools/sync-roleplay-consumers.mjs --extra ../x/roleplay-consumers.json   # 非公開の対応表を足す
 *
 *   クローンが兄弟フォルダに並んでいない環境では、`dir` → クローンの場所を書いた JSON
 *   （`{ "paths": { "APHRNTs_100": "C:/..." } }`）を `--paths` で渡す。省略時は
 *   tools/roleplay-consumers.local.json があれば読む（Git 管理外・環境ごと）。載っていない `dir` は `--root` 配下を見る。
 *
 * @author 100BeautiesLab.
 * @version 1.0.0
 * @dependencies tools/roleplay/sections.mjs（splitSections / diffSections）, tools/roleplay/render.mjs（normalizeEol）
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync, execSync } from "node:child_process";
import { splitSections, diffSections } from "./roleplay/sections.mjs";
import { normalizeEol } from "./roleplay/render.mjs";

/** キャラクター設定ブロックの H1 見出し */
const BLOCK_HEADING = /^#\s+あなたが演じる「.+」というキャラクターについて\s*$/;

/**
 * Markdown を見出し単位に分け、各節の行範囲を付けて返す。
 * splitSections の raw は行をそのまま連結したものなので、行数から位置を逆算できる。
 * @param {string} md LF 正規化済みの Markdown
 * @returns {{ lines: string[], firstHead: number, sections: Array<{heading:string, level:number, raw:string, start:number, end:number}> }}
 */
export function indexSections(md) {
  const lines = md.split("\n");
  const { sections } = splitSections(md);
  const used = sections.reduce((n, s) => n + s.raw.split("\n").length, 0);
  let cursor = lines.length - used;
  const firstHead = cursor;
  const out = sections.map((s) => {
    const start = cursor;
    cursor += s.raw.split("\n").length;
    return { ...s, start, end: cursor };
  });
  return { lines, firstHead, sections: out };
}

/**
 * キャラクター設定ブロック（H1 とその配下）の節の範囲を返す。
 * @param {ReturnType<typeof indexSections>} idx
 * @returns {{ from: number, to: number } | null} sections 配列上の [from, to)
 */
export function findCharacterBlock(idx) {
  const from = idx.sections.findIndex(
    (s) => s.level === 1 && BLOCK_HEADING.test(s.heading),
  );
  if (from < 0) return null;
  let to = from + 1;
  while (to < idx.sections.length && idx.sections[to].level > 1) to++;
  return { from, to };
}

/** 節の raw から前後の空行を除く */
function trimBlank(s) {
  return s.replace(/^\n+/, "").replace(/\n+$/, "");
}

/** インデント付きコードを除く Markdown の区切り線。 */
const THEMATIC_BREAK =
  /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const BLANK_LINE = /^[ \t]*$/;

/**
 * 節の本文と、末尾の区切り線を分ける（区切り線は写しの体裁なので持ち回るため）。
 * @param {string} raw
 * @returns {{ body: string, rule: string }} rule は前後の空行を除いた区切り線（無ければ ""）
 */
function splitTrailingRule(raw) {
  const lines = trimBlank(raw).split("\n");
  let end = lines.length;
  while (end > 1 && BLANK_LINE.test(lines[end - 1])) end--;
  const rules = [];
  let ruleStart = end;
  while (ruleStart > 1 && THEMATIC_BREAK.test(lines[ruleStart - 1])) {
    const line = lines[ruleStart - 1];
    const previous = lines[ruleStart - 2];
    // 段落に続く連続ハイフンは Setext 見出しの下線と区別する。
    if (
      /^ {0,3}-+[ \t]*$/.test(line) &&
      ruleStart > 2 &&
      !BLANK_LINE.test(previous) &&
      !THEMATIC_BREAK.test(previous)
    )
      break;
    rules.unshift(line);
    ruleStart--;
    while (ruleStart > 1 && BLANK_LINE.test(lines[ruleStart - 1])) ruleStart--;
  }
  if (!rules.length) return { body: trimBlank(raw), rule: "" };
  // 閉じていないコードフェンス内にある線は節の区切りに使わない。
  let fence = null;
  for (const line of lines.slice(1, ruleStart)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!marker) continue;
    if (!fence) fence = marker[1];
    else if (
      marker[1][0] === fence[0] &&
      marker[1].length >= fence.length &&
      BLANK_LINE.test(marker[2])
    )
      fence = null;
  }
  if (fence) return { body: trimBlank(raw), rule: "" };
  return {
    body: lines.slice(0, ruleStart).join("\n"),
    rule: rules.join("\n\n"),
  };
}

/** 本文の後ろへ区切り線を付け直す */
function withRule(body, rule) {
  return [body, rule].filter(Boolean).join("\n\n");
}

/** 見出し行の比較用キー（末尾空白を除く） */
function headKey(h) {
  return String(h).replace(/\s+$/, "");
}

/**
 * 語句の置換（[from, to] の組を順に、すべての出現へ）。
 * @param {string} text
 * @param {Array<[string, string]>} [pairs]
 */
export function applyReplace(text, pairs) {
  let out = text;
  for (const [from, to] of pairs || []) out = out.split(from).join(to);
  return out;
}

/**
 * 写しの行列のうち [start, end) を差し替え、前後の空行を 1 行に整える。
 * @param {string[]} lines
 * @param {number} start
 * @param {number} end
 * @param {string} replacement 前後に空行を持たないテキスト
 */
function spliceLines(lines, start, end, replacement) {
  const head = trimBlank(lines.slice(0, start).join("\n"));
  const tail = trimBlank(lines.slice(end).join("\n"));
  return [head, replacement, tail].filter((s) => s.length > 0).join("\n\n");
}

/**
 * character-block モード: 写しのキャラクター設定ブロックを正本のもので置き換える。
 * `keep` の節（見出し行で指定）は、子見出しごと、写しで直前にあった節の後ろへ戻す。
 * 直前の節が正本側に無ければブロックの末尾へ置く。
 * @param {string} target 写し（LF）
 * @param {string} source 正本（LF）
 * @param {{ keep?: string[] }} [opt]
 * @returns {string}
 */
export function syncCharacterBlock(target, source, opt = {}) {
  const t = indexSections(target);
  const s = indexSections(source);
  const tb = findCharacterBlock(t);
  const sb = findCharacterBlock(s);
  if (!tb)
    throw new Error(
      "写しにキャラクター設定ブロック（# あなたが演じる「…」というキャラクターについて）がありません",
    );
  if (!sb) throw new Error("正本にキャラクター設定ブロックがありません");

  const block = s.sections.slice(sb.from, sb.to).map((x) => ({
    heading: x.heading,
    level: x.level,
    raw: trimBlank(x.raw),
  }));
  const keep = new Set((opt.keep || []).map(headKey));
  const tSecs = t.sections.slice(tb.from, tb.to);
  for (let i = 0; i < tSecs.length; i++) {
    const sec = tSecs[i];
    if (!keep.has(headKey(sec.heading))) continue;
    if (block.some((b) => headKey(b.heading) === headKey(sec.heading)))
      continue;
    // 子見出し（より深い見出し）は節の一部として、まとめて持ち回る。
    // ただし正本にもある見出しは正本側の節を使うので、持ち回らない（二重になるため）
    let last = i + 1;
    while (last < tSecs.length && tSecs[last].level > sec.level) last++;
    const kept = tSecs
      .slice(i, last)
      .filter(
        (x, k) =>
          k === 0 ||
          !block.some((b) => headKey(b.heading) === headKey(x.heading)),
      )
      .map((x) => ({
        heading: x.heading,
        level: x.level,
        raw: trimBlank(x.raw),
      }));
    // 直前にあった節のうち、新しいブロックにも残っているものを探す
    let at = -1;
    for (let j = i - 1; j >= 0 && at < 0; j--) {
      at = block.findIndex(
        (b) => headKey(b.heading) === headKey(tSecs[j].heading),
      );
    }
    let insert = block.length;
    if (at >= 0) {
      // 錨の節の子（より深い見出し）を飛ばした位置へ置く
      insert = at + 1;
      while (insert < block.length && block[insert].level > block[at].level)
        insert++;
    }
    block.splice(insert, 0, ...kept);
    i = last - 1;
  }

  const start = t.sections[tb.from].start;
  const end = t.sections[tb.to - 1].end;
  return spliceLines(t.lines, start, end, block.map((b) => b.raw).join("\n\n"));
}

/**
 * sections モード: 正本のキャラクター設定ブロック配下の節を、同じ見出しの写しの節へ上書きする。
 * 写しに無い節は、正本で直前にある節（写しにもあるもの）の後ろへ差し込む。`drop` の節は消す。
 * 写し独自の節（声カードなど）はそのまま残す。
 * 節の末尾の区切り線（`---` 等）は写しの体裁として扱う。上書きした節は写しの区切り線を保ち、
 * 消した節の区切り線は直前の節へ移す。正本側の節末尾の区切り線は持ち込まない。
 * @param {string} target 写し（LF）
 * @param {string} source 正本（LF）
 * @param {{ drop?: string[] }} [opt]
 * @returns {string}
 */
export function syncSections(target, source, opt = {}) {
  const t = indexSections(target);
  const s = indexSections(source);
  const sb = findCharacterBlock(s);
  if (!sb) throw new Error("正本にキャラクター設定ブロックがありません");
  const srcSecs = s.sections.slice(sb.from + 1, sb.to);
  const srcByKey = new Map(
    srcSecs.map((x) => [headKey(x.heading), splitTrailingRule(x.raw).body]),
  );
  const drop = new Set((opt.drop || []).map(headKey));
  let head = trimBlank(t.lines.slice(0, t.firstHead).join("\n"));

  /** @type {Array<{ key: string, text: string, rule: string }>} 写しの節を上書き・削除した列 */
  const out = [];
  for (const sec of t.sections) {
    const key = headKey(sec.heading);
    const own = splitTrailingRule(sec.raw);
    if (drop.has(key)) {
      // 消す節が持っていた区切り線は、直前の節へ移す（後ろの節との境目を保つため）
      const prev = out.at(-1);
      if (prev) prev.rule = withRule(prev.rule, own.rule);
      else head = withRule(head, own.rule);
      continue;
    }
    out.push({
      key,
      text: srcByKey.has(key) ? srcByKey.get(key) : own.body,
      rule: own.rule,
    });
  }
  // 写しに無い正本の節を差し込む
  for (let i = 0; i < srcSecs.length; i++) {
    const key = headKey(srcSecs[i].heading);
    if (out.some((o) => o.key === key)) continue;
    let insert = -1;
    for (let j = i - 1; j >= 0 && insert < 0; j--) {
      const k = out.findIndex((o) => o.key === headKey(srcSecs[j].heading));
      if (k >= 0) insert = k + 1;
    }
    const afterAnchor = insert >= 0;
    if (insert < 0) {
      // 正本で後ろにある節の手前へ
      for (let j = i + 1; j < srcSecs.length && insert < 0; j++) {
        const k = out.findIndex((o) => o.key === headKey(srcSecs[j].heading));
        if (k >= 0) insert = k;
      }
    }
    if (insert < 0) insert = out.length;
    // 錨の節が区切り線で終わっていたら、差し込んだ節の後ろへ送る（境目の位置を保つため）
    const prev = afterAnchor ? out[insert - 1] : null;
    const rule = prev && prev.rule ? prev.rule : "";
    if (prev) prev.rule = "";
    out.splice(insert, 0, {
      key,
      text: srcByKey.get(key),
      rule,
    });
  }

  return [head, ...out.map((o) => withRule(o.text, o.rule))]
    .filter((x) => x.length > 0)
    .join("\n\n");
}

/**
 * 比較用の正規化（改行コード・行末空白・末尾の空行の違いを無視する）。
 * @param {string} s
 */
export function normalizeForCompare(s) {
  return normalizeEol(s)
    .replace(/[ \t]+$/gm, "")
    .replace(/^\n+/, "")
    .replace(/\n+$/, "");
}

/**
 * 1 つの写しについて、正本に合わせた内容を作る（notify 以外）。
 * @param {{ mode: string, keep?: string[], drop?: string[], replace?: Array<[string,string]> }} target 対応表の 1 行
 * @param {string} existing 写しの現在の内容
 * @param {string} sourceText 正本の内容
 * @returns {{ changed: boolean, next: string, diff: Array<{heading:string, status:string}> }}
 */
export function planTarget(target, existing, sourceText) {
  const cur = normalizeEol(existing);
  const src = applyReplace(normalizeEol(sourceText), target.replace);
  let body;
  switch (target.mode) {
    case "full":
      body = trimBlank(src);
      break;
    case "character-block":
      body = syncCharacterBlock(cur, src, { keep: target.keep });
      break;
    case "sections":
      body = syncSections(cur, src, { drop: target.drop });
      break;
    default:
      throw new Error(`未対応の mode: ${target.mode}`);
  }
  // 写しの先頭空行・末尾改行の有無は写しのまま残す
  const lead = (cur.match(/^\n*/) || [""])[0];
  const trail = /\n$/.test(cur) ? "\n" : "";
  const next = lead + trimBlank(body) + trail;
  const changed = normalizeForCompare(next) !== normalizeForCompare(cur);
  const diff = changed
    ? diffSections(cur, next).filter((d) => d.status !== "unchanged")
    : [];
  return { changed, next, diff };
}

/**
 * 写しの改行コードに合わせて書き出す（Windows で作られた写しは CRLF のまま保つ）。
 * @param {string} existingRaw 写しの元の内容
 * @param {string} next LF の新しい内容
 */
export function restoreEol(existingRaw, next) {
  return /\r\n/.test(existingRaw) ? next.replace(/\n/g, "\r\n") : next;
}

/* ------------------------------------------------------------------ CLI */

/**
 * 公開の対応表へ、別の場所に置いた対応表（非公開リポジトリの写しなど）を足す。
 * 同じ正本キーに別のパスを割り当てる指定と、同じ写しファイルの二重指定は取り違えのもとなので止める。
 * @param {{ sources: Record<string,string>, consumers: object[] }} manifest
 * @param {Array<{ sources?: Record<string,string>, consumers?: object[] }>} extras
 */
export function mergeManifests(manifest, extras) {
  const sources = { ...manifest.sources };
  const consumers = [...manifest.consumers];
  const keys = (c) =>
    c.targets.map((x) => `${c.dir || c.repo.split("/").pop()}/${x.path}`);
  const seen = new Set(consumers.flatMap(keys));
  for (const extra of extras) {
    for (const [key, rel] of Object.entries(extra.sources || {})) {
      if (sources[key] && sources[key] !== rel)
        throw new Error(`正本キーが別のパスで重複しています: ${key}`);
      sources[key] = rel;
    }
    for (const c of extra.consumers || []) {
      for (const k of keys(c)) {
        if (seen.has(k)) throw new Error(`写しが二重に指定されています: ${k}`);
        seen.add(k);
      }
      consumers.push(c);
    }
  }
  return { ...manifest, sources, consumers };
}

/** 引数を読む */
function parseArgs(argv) {
  const opt = {
    root: "..",
    repos: null,
    write: false,
    check: false,
    json: false,
    manifest: null,
    paths: null,
    extra: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () =>
      a.includes("=") ? a.slice(a.indexOf("=") + 1) : argv[++i];
    if (a === "--write") opt.write = true;
    else if (a === "--check") opt.check = true;
    else if (a === "--json") opt.json = true;
    else if (a.startsWith("--root")) opt.root = val();
    else if (a.startsWith("--repo"))
      opt.repos = val()
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    else if (a.startsWith("--manifest")) opt.manifest = val();
    else if (a.startsWith("--paths")) opt.paths = val();
    else if (a.startsWith("--extra")) opt.extra.push(val());
    else if (a === "-h" || a === "--help") opt.help = true;
    else throw new Error(`不明な引数: ${a}`);
  }
  return opt;
}

/** 浅いクローンの履歴の切れ目（.git/shallow に並ぶコミット）。浅くなければ空 */
function shallowBoundary(repoDir) {
  try {
    const rel = execFileSync(
      "git",
      ["-C", repoDir, "rev-parse", "--git-path", "shallow"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    ).trim();
    const file = resolve(repoDir, rel);
    if (!existsSync(file)) return new Set();
    return new Set(readFileSync(file, "utf8").split(/\s+/).filter(Boolean));
  } catch {
    return new Set();
  }
}

/**
 * ファイルの最終コミット時刻（UNIX 秒）。git が無い・未コミットなら null。
 * 浅いクローンで見つかったのが履歴の切れ目のコミットなら、本当の最終更新はもっと前かもしれない。
 * その時刻で比べると「要確認」を取り違えるので、判定できない印として undefined を返す
 */
function lastCommitTime(repoDir, relPath) {
  try {
    const out = execFileSync(
      "git",
      ["-C", repoDir, "log", "-1", "--format=%H %ct", "--", relPath],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ).trim();
    if (!out) return null;
    const [hash, time] = out.split(" ");
    if (shallowBoundary(repoDir).has(hash)) return undefined;
    return Number(time);
  } catch {
    return null;
  }
}

/** 現在の HEAD（短縮） */
function headCommit(repoDir) {
  try {
    return execFileSync(
      "git",
      ["-C", repoDir, "rev-parse", "--short", "HEAD"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    ).trim();
  } catch {
    return null;
  }
}

/**
 * 対応表のすべての写しを調べ、必要なら書き込む。
 * @param {object} manifest
 * @param {{ dbRoot: string, root: string, repos: string[]|null, write: boolean }} ctx
 */
export function run(manifest, ctx) {
  const results = [];
  for (const consumer of manifest.consumers) {
    const name = consumer.dir || consumer.repo.split("/").pop();
    if (ctx.repos && !ctx.repos.some((r) => r === name || r === consumer.repo))
      continue;
    const repoDir = ctx.paths?.[name]
      ? resolve(ctx.paths[name])
      : resolve(ctx.root, name);
    const base = {
      repo: consumer.repo,
      dir: name,
      base: consumer.base,
      draft: !!consumer.draft,
    };
    if (!existsSync(repoDir)) {
      results.push({ ...base, path: null, status: "repo-missing" });
      continue;
    }
    for (const target of consumer.targets) {
      const srcRel = manifest.sources[target.source];
      const row = {
        ...base,
        path: target.path,
        source: srcRel,
        mode: target.mode,
        note: target.note || null,
      };
      const srcAbs = srcRel ? join(ctx.dbRoot, srcRel) : null;
      const tgtAbs = join(repoDir, target.path);
      if (!srcAbs || !existsSync(srcAbs)) {
        results.push({ ...row, status: "source-missing" });
        continue;
      }
      if (!existsSync(tgtAbs)) {
        results.push({ ...row, status: "target-missing" });
        continue;
      }
      if (target.mode === "notify") {
        const s = lastCommitTime(ctx.dbRoot, srcRel);
        const t = lastCommitTime(repoDir, target.path);
        const unknown = s === undefined || t === undefined;
        const stale = s != null && t != null && s > t;
        results.push({
          ...row,
          status: unknown ? "unknown" : stale ? "stale" : "ok",
          sourceTime: s,
          targetTime: t,
        });
        continue;
      }
      const raw = readFileSync(tgtAbs, "utf8");
      try {
        const plan = planTarget(target, raw, readFileSync(srcAbs, "utf8"));
        if (plan.changed && ctx.write) {
          writeFileSync(tgtAbs, restoreEol(raw, plan.next), "utf8");
        }
        results.push({
          ...row,
          status: plan.changed ? (ctx.write ? "written" : "differs") : "ok",
          sections: plan.diff,
        });
      } catch (e) {
        results.push({ ...row, status: "error", error: e.message });
      }
    }
    // post は書き込みの有無によらず実行する。前回 post だけが失敗した場合、写しは書き込み済みで
    // 今回は「一致」になるので、書き込んだときだけ実行すると生成物が古いまま残る
    if (ctx.write && consumer.post) {
      try {
        // 出力は stderr へ流す（--json の標準出力を汚さない）
        execSync(consumer.post, { cwd: repoDir, stdio: ["ignore", 2, 2] });
      } catch (e) {
        results.push({
          ...base,
          path: null,
          status: "error",
          error: `post 失敗: ${consumer.post}: ${e.message}`,
        });
      }
    }
  }
  return results;
}

/** 結果を人が読める表にする */
function formatTable(results) {
  const label = {
    ok: "一致",
    differs: "差分あり",
    written: "書き込み済み",
    stale: "要確認（正本が新しい）",
    unknown:
      "判定できない（浅いクローン。git fetch --unshallow してから再実行）",
    error: "エラー",
    "repo-missing": "クローン無し",
    "source-missing": "正本無し",
    "target-missing": "写し無し",
  };
  const lines = [];
  for (const r of results) {
    const where = r.path ? `${r.dir}/${r.path}` : r.dir;
    let line = `- [${label[r.status] || r.status}] ${where}`;
    if (r.sections && r.sections.length) {
      line += ` … ${r.sections.map((d) => `${d.status}: ${d.heading.replace(/^#+\s*/, "")}`).join(" / ")}`;
    }
    if (r.error) line += ` … ${r.error}`;
    if (r.note && r.status !== "ok") line += `（${r.note}）`;
    lines.push(line);
  }
  return lines.join("\n");
}

async function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const dbRoot = resolve(here, "..");
  const opt = parseArgs(process.argv.slice(2));
  if (opt.help) {
    console.log(
      "usage: node tools/sync-roleplay-consumers.mjs [--root <兄弟クローンの親>] [--paths <dir→場所の JSON>] [--extra <追加の対応表>]... [--repo a,b] [--write] [--check] [--json]",
    );
    return;
  }
  const manifestPath = opt.manifest
    ? resolve(opt.manifest)
    : join(here, "roleplay-consumers.json");
  const base = JSON.parse(readFileSync(manifestPath, "utf8"));
  const root = resolve(dbRoot, opt.root);
  // クローンの場所の上書き（環境ごと）。相対パスはその JSON の置き場所から解決する
  const pathsFile = opt.paths
    ? resolve(opt.paths)
    : join(here, "roleplay-consumers.local.json");
  let paths = null;
  const extraFiles = opt.extra.map((f) => resolve(f));
  if (existsSync(pathsFile)) {
    const local = JSON.parse(readFileSync(pathsFile, "utf8"));
    extraFiles.push(
      ...(local.extra || []).map((f) => resolve(dirname(pathsFile), f)),
    );
    const raw = local.paths || {};
    paths = Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, resolve(dirname(pathsFile), v)]),
    );
  } else if (opt.paths)
    throw new Error(`--paths のファイルがありません: ${pathsFile}`);
  const manifest = mergeManifests(
    base,
    [...new Set(extraFiles)].map((f) => JSON.parse(readFileSync(f, "utf8"))),
  );
  const results = run(manifest, {
    dbRoot,
    root,
    paths,
    repos: opt.repos,
    write: opt.write,
  });
  const report = {
    generatedAt: new Date().toISOString(),
    sourceCommit: headCommit(dbRoot),
    root,
    write: opt.write,
    results,
  };

  const cacheDir = join(dbRoot, ".cache", "roleplay-consumers");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(
    join(cacheDir, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
    "utf8",
  );

  if (opt.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(
      `[roleplay-consumers] 正本 ${report.sourceCommit || "?"} / 対象 ${root}`,
    );
    console.log(formatTable(results));
  }
  const pending = results.filter((r) =>
    [
      "differs",
      "stale",
      "unknown",
      "error",
      "source-missing",
      "target-missing",
    ].includes(r.status),
  );
  if (opt.check && pending.length) process.exitCode = 1;
  if (results.some((r) => r.status === "error")) process.exitCode = 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
