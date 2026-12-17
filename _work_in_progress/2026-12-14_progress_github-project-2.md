# 2026-12-14 百花繚乱研究所の GitHub Project #2 初期整備

## 目的と範囲

[Project #1 の運用要件](https://github.com/radiann-kswg/LustrousTechnica_Instrument/blob/main/PROJECT-REQUIREMENTS.md)を参考に、[Project #2](https://github.com/users/radiann-kswg/projects/2) で一次創作・関連コンテンツ・AIプロンプトの公開と、制作作業の進捗を分けて確認できるようにした。
本体ローカルの develop（4dc572cb）を参照。変更先は Project #2 とこのログ。創作本文、リポジトリ設定、元の Issue・PR、Project #1 は変更していない。

## Codex の初期設定と検証

- [全件](https://github.com/users/radiann-kswg/projects/2/views/1) はリポジトリ別。公開18リポジトリの未完了 Issue 12件・PR 2件を照合し、既存6件に8件を追加。下書き PR も含む。区分が空の案件が対象。
- [主要案件](https://github.com/users/radiann-kswg/projects/2/views/7) を先頭へ移動。初期の Featured は CreationsDB #72・#77、GeneratorsAI #112、ShapeChangerAI #88。優先度・担当・期限を設定せず、元の案件を参照。
- [一次創作9件](https://github.com/users/radiann-kswg/projects/2/views/8)、[関連コンテンツ11件と制作基盤5件](https://github.com/users/radiann-kswg/projects/2/views/9)、[AIプロンプト7件](https://github.com/users/radiann-kswg/projects/2/views/10) を下書きとして追加。Status は空欄。関連コンテンツとプロンプトは作品別。
- [リリース管理](https://github.com/users/radiann-kswg/projects/2/views/11) は公開状況別。初期32件の内訳は公開済15・一部公開6・準備中2・要確認9。公開日の実績と予定日は未入力。確認した資料と集計時点は各カード本文に記載。
- 一次創作の数値は Primary の対象レコードに限定。プロンプトは配布用ファイル単位で、同じ番号の別パスも含む。監修や利用許諾は別途確認する。[補完状況の集計](./2026-12-14_progress-of-roleplay-prompt-for-numbertales.md)の52件はナンバーテールズの補完対象のみ。
- Project の README に各ビューと使い方を追記。Chrome で [ワークフロー](https://github.com/users/radiann-kswg/projects/2/workflows) を確認し、再開した Issue・PR を Ready にする設定を有効化。既存の Done 連動で元の Issue が閉じるため、実案件の開閉テストはしていない。
- 初期46件を API で再取得。台帳の本文・区分・作品・公開状況・メモの不一致、未完了案件の登録漏れ、案件 URL の重複と台帳の同名重複はいずれも0件。グループ設定は保存後に API でも確認。

## 分担と残作業

- Claude は CreationsDB の develop・addon-ai-tag・roleplay-feat 別の整理と README への追記を担当。上記件数はその追加前。既存の初期カードを再投入しない。
- 作品4件と関連コンテンツ5件は公開範囲または提供状況の確認待ち。公開予定や監修完了を推測で補わない。
- 標準の自動追加は CreationsDB のオープン Issue が対象。全リポジトリの定期同期は未設定。下の照合で不足した公開案件は URL から登録できる。終了済みの履歴・監修状態は照合対象外。

## 手動での照合

GitHub CLI でログインした環境で、次のブロックを Node.js の標準入力に渡して実行する。公開リポジトリの現在のオープン案件が対象。アーカイブ済みカードは有効件数から除く。重複タイトルは確認候補として数える。

```js
// Node.js と gh で、公開リポジトリの未完了案件を照合する。書き込みは行わない。
const { execFileSync } = require("node:child_process");
function query(source, variables = {}) {
  const response = JSON.parse(execFileSync("gh", ["api", "graphql", "--input", "-"], {
    input: JSON.stringify({query: source, variables}), encoding: "utf8"
  }));
  if (response.errors || !response.data) throw Error("取得失敗");
  return response.data;
}
const page = "pageInfo{hasNextPage endCursor} totalCount";
function collect(get) {
  const result = [];
  let cursor = null, total;
  do {
    const batch = get(cursor);
    total ??= batch.totalCount;
    if (total !== batch.totalCount || batch.nodes.some(x => !x)) throw Error("取得中に一覧が変化");
    result.push(...batch.nodes);
    if (!batch.pageInfo.hasNextPage) break;
    const next = batch.pageInfo.endCursor;
    if (!next || next === cursor) throw Error("次ページ不明");
    cursor = next;
  } while (true);
  if (total !== result.length) throw Error("取得漏れ");
  return result;
}
function project(key, fields) {
  return collect(cursor => query(`query($cursor:String){
    user(login:"radiann-kswg"){projectV2(number:2){
      ${key}(first:100,after:$cursor){${page} nodes{${fields}}}
    }}}`, {cursor}).user.projectV2[key]);
}
const repos = project("repositories", "name isPrivate");
const items = project("items", "isArchived content{__typename ...on Issue{url state} ...on PullRequest{url state} ...on DraftIssue{title}}");
const expected = [];
for (const {name,isPrivate} of repos) {
  if (isPrivate) continue;
  for (const key of ["issues","pullRequests"]) {
    const rows = collect(cursor => query(`query($name:String!,$cursor:String){
      repository(owner:"radiann-kswg",name:$name){
        ${key}(states:OPEN,first:100,after:$cursor){${page} nodes{url}}
      }}`, {name,cursor}).repository[key]);
    expected.push(...rows.map(x=>x.url));
  }
}
const active = items.filter(x=>!x.isArchived).map(x=>x.content);
if (active.some(x=>!x || x.__typename==="REDACTED")) throw Error("閲覧できない項目あり");
const urls = active.filter(x=>x.url).map(x=>x.url);
const titles = active.filter(x=>x.__typename==="DraftIssue").map(x=>x.title);
const duplicates = a => [...new Set(a.filter((x,i)=>a.indexOf(x)!==i))].length;
console.log({publicRepos:repos.filter(r=>!r.isPrivate).length, open:expected.length,
  missing:expected.filter(url=>!urls.includes(url)), duplicateUrls:duplicates(urls),
  drafts:titles.length, duplicateTitles:duplicates(titles)});
```
