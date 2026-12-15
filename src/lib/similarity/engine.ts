import type {
	AnalysisResult,
	CorpusDocument,
	HighlightSpan,
	SourceMatch,
} from "@/types/refcheck";

interface Token {
	norm: string;
	start: number;
	end: number;
}

interface TokenMatchSpan {
	userTokenStart: number;
	userTokenEnd: number;
	refTokenStart: number;
	refTokenEnd: number;
}

const SOURCE_COLORS = [
	"#FF6B6B",
	"#4ECDC4",
	"#FFE66D",
	"#A78BFA",
	"#F59E0B",
	"#34D399",
	"#F472B6",
	"#60A5FA",
];

const DEFAULT_NGRAM_SIZE = 5;

export function tokenizeWithOffsets(text: string): Token[] {
	const tokens: Token[] = [];
	const regex = /[\p{L}\p{N}]+/gu;
	let match: RegExpExecArray | null;

	while ((match = regex.exec(text)) !== null) {
		tokens.push({
			norm: match[0].toLowerCase(),
			start: match.index,
			end: match.index + match[0].length,
		});
	}

	return tokens;
}

function buildNgramKey(tokens: Token[], startIdx: number, n: number): string {
	let key = tokens[startIdx].norm;
	for (let i = 1; i < n; i++) {
		key += "\u0000" + tokens[startIdx + i].norm;
	}
	return key;
}

function findTokenSpans(
	userTokens: Token[],
	refTokens: Token[],
	ngramSize: number
): TokenMatchSpan[] {
	const effectiveN = Math.min(ngramSize, userTokens.length, refTokens.length);
	if (effectiveN < 2) {
		return [];
	}

	const refIndex = new Map<string, number[]>();
	for (let r = 0; r <= refTokens.length - effectiveN; r++) {
		const key = buildNgramKey(refTokens, r, effectiveN);
		const list = refIndex.get(key);
		if (list) {
			list.push(r);
		} else {
			refIndex.set(key, [r]);
		}
	}

	const rawSpans: TokenMatchSpan[] = [];
	let u = 0;

	while (u <= userTokens.length - effectiveN) {
		const key = buildNgramKey(userTokens, u, effectiveN);
		const candidates = refIndex.get(key);

		if (!candidates) {
			u++;
			continue;
		}

		let bestLen = 0;
		let bestRefStart = candidates[0];

		for (const r of candidates) {
			let len = effectiveN;
			while (
				u + len < userTokens.length &&
				r + len < refTokens.length &&
				userTokens[u + len].norm === refTokens[r + len].norm
			) {
				len++;
			}
			if (len > bestLen) {
				bestLen = len;
				bestRefStart = r;
			}
		}

		rawSpans.push({
			userTokenStart: u,
			userTokenEnd: u + bestLen - 1,
			refTokenStart: bestRefStart,
			refTokenEnd: bestRefStart + bestLen - 1,
		});

		// Advance past the matched segment to avoid redundant overlapping n-gram matches
		u += bestLen;
	}

	if (rawSpans.length <= 1) {
		return rawSpans;
	}

	// Merge overlapping or directly adjacent spans
	const merged: TokenMatchSpan[] = [rawSpans[0]];
	for (let i = 1; i < rawSpans.length; i++) {
		const prev = merged[merged.length - 1];
		const curr = rawSpans[i];

		if (curr.userTokenStart <= prev.userTokenEnd + 1) {
			prev.userTokenEnd = Math.max(prev.userTokenEnd, curr.userTokenEnd);
			prev.refTokenEnd = Math.max(prev.refTokenEnd, curr.refTokenEnd);
		} else {
			merged.push(curr);
		}
	}

	return merged;
}

export function getRiskLevel(score: number): "low" | "medium" | "high" {
	if (score < 20) return "low";
	if (score < 50) return "medium";
	return "high";
}

export function analyzeSimilarity(
	userText: string,
	corpus: CorpusDocument[],
	ngramSize: number = DEFAULT_NGRAM_SIZE
): AnalysisResult {
	const userTokens = tokenizeWithOffsets(userText);

	if (userTokens.length === 0 || corpus.length === 0) {
		return {
			similarityScore: 0,
			riskLevel: "low",
			sources: [],
			highlights: [],
			analyzedAt: new Date().toISOString(),
		};
	}

	const globalMatchedUserTokens = new Uint8Array(userTokens.length);
	const sources: SourceMatch[] = [];
	const highlights: HighlightSpan[] = [];

	corpus.forEach((doc, idx) => {
		const refTokens = tokenizeWithOffsets(doc.content);
		const spans = findTokenSpans(userTokens, refTokens, ngramSize);
		const color = SOURCE_COLORS[idx % SOURCE_COLORS.length];

		const docMatchedUserTokens = new Uint8Array(userTokens.length);

		for (const span of spans) {
			for (let t = span.userTokenStart; t <= span.userTokenEnd; t++) {
				docMatchedUserTokens[t] = 1;
				globalMatchedUserTokens[t] = 1;
			}

			highlights.push({
				sourceId: doc.id,
				sourceName: doc.name,
				color,
				userStart: userTokens[span.userTokenStart].start,
				userEnd: userTokens[span.userTokenEnd].end,
				refStart: refTokens[span.refTokenStart].start,
				refEnd: refTokens[span.refTokenEnd].end,
			});
		}

		let docMatchedCount = 0;
		for (let i = 0; i < docMatchedUserTokens.length; i++) {
			docMatchedCount += docMatchedUserTokens[i];
		}

		const similarity = Math.round((docMatchedCount / userTokens.length) * 100);

		sources.push({
			id: doc.id,
			name: doc.name,
			similarity,
			matchCount: spans.length,
			color,
		});
	});

	let totalMatchedCount = 0;
	for (let i = 0; i < globalMatchedUserTokens.length; i++) {
		totalMatchedCount += globalMatchedUserTokens[i];
	}

	const similarityScore = Math.round(
		(totalMatchedCount / userTokens.length) * 100
	);

	sources.sort((a, b) => b.similarity - a.similarity);

	return {
		similarityScore,
		riskLevel: getRiskLevel(similarityScore),
		sources,
		highlights,
		analyzedAt: new Date().toISOString(),
	};
}
