const token = /^[A-Za-z0-9][A-Za-z0-9_-]*$/u;

/**
 * 場面の試演で、話題の候補と受理済みの順序をローカルで管理する（#51 B）。
 * 状態は凍結した値で返し、操作ごとに新しい状態を作る。モデルには `candidates()` の結果だけを渡す。
 */
export function createTopicTrial(topics) {
	if (!Array.isArray(topics) || topics.length === 0) throw new Error('topics');
	const ids = new Set();
	for (const [i, topic] of topics.entries()) {
		const ok = topic && typeof topic.id === 'string' && token.test(topic.id) && !ids.has(topic.id) &&
			typeof topic.label === 'string' && topic.label.trim();
		if (!ok) throw new Error(`topics[${i}]`);
		ids.add(topic.id);
	}
	return Object.freeze({ topics: Object.freeze(topics.map(t => Object.freeze({ id: t.id, label: t.label }))), accepted: Object.freeze([]) });
}

/** まだ選ばれていない話題を、作者が並べた順で返す。 */
export function candidates(state) {
	return state.topics.filter(t => !state.accepted.includes(t.id));
}

/**
 * 1 回の応答を状態へ反映する。`accept` だけが話題を一度だけ消費し、`hold`・`confirm` は状態を変えない。
 * 話題をまだ選べない場合も、ID を省いて保留・確認できる。指定された未知の ID と、受理済みの話題の再受理は拒否する。
 */
export function applyTurn(state, { kind, topicId }) {
	const deferred = kind === 'hold' || kind === 'confirm';
	if (deferred && topicId === undefined) return state;
	if (!state.topics.some(t => t.id === topicId)) throw new Error('未知の話題');
	if (deferred) return state;
	if (kind !== 'accept') throw new Error('未知の操作');
	if (state.accepted.includes(topicId)) throw new Error('選択済みの話題');
	return Object.freeze({ topics: state.topics, accepted: Object.freeze([...state.accepted, topicId]) });
}

/** 受理済みの順序を消し、同じ話題で最初からやり直す。 */
export function resetTrial(state) {
	return Object.freeze({ topics: state.topics, accepted: Object.freeze([]) });
}
