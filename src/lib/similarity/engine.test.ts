import { describe, expect, it } from "vitest";
import {
	analyzeSimilarity,
	tokenizeWithOffsets,
} from "@/lib/similarity/engine";
import type { CorpusDocument } from "@/types/refcheck";

function makeDoc(id: string, name: string, content: string): CorpusDocument {
	return {
		id,
		name,
		content,
		wordCount: content.trim() ? content.trim().split(/\s+/).length : 0,
		addedAt: "2026-12-15T00:00:00.000Z",
	};
}

describe("tokenizeWithOffsets", () => {
	it("extracts lowercased tokens with exact character offsets", () => {
		const text = "Hello, World! AI-2026.";
		const tokens = tokenizeWithOffsets(text);
		expect(tokens.map((t) => t.norm)).toEqual(["hello", "world", "ai", "2026"]);
		expect(text.slice(tokens[0].start, tokens[0].end)).toBe("Hello");
		expect(text.slice(tokens[1].start, tokens[1].end)).toBe("World");
	});

	it("handles Unicode and accented characters", () => {
		const text = "Penelitian café résumé naïve.";
		const tokens = tokenizeWithOffsets(text);
		expect(tokens.map((t) => t.norm)).toEqual([
			"penelitian",
			"café",
			"résumé",
			"naïve",
		]);
	});
});

describe("analyzeSimilarity", () => {
	it("returns zero score when userText, corpus, or punctuation-only text is empty", () => {
		const corpus = [makeDoc("1", "ref.txt", "some reference text here")];
		expect(analyzeSimilarity("", corpus).similarityScore).toBe(0);
		expect(analyzeSimilarity("... --- !!!", corpus).similarityScore).toBe(0);
		expect(analyzeSimilarity("some user text", []).similarityScore).toBe(0);
	});

	it("handles short documents with fewer than 5 tokens and returns 0 for single-token texts", () => {
		const shortMatch = analyzeSimilarity("neural networks", [
			makeDoc("1", "short.txt", "neural networks"),
		]);
		expect(shortMatch.similarityScore).toBe(100);
		expect(shortMatch.highlights).toHaveLength(1);

		const singleToken = analyzeSimilarity("neural", [
			makeDoc("1", "single.txt", "neural"),
		]);
		expect(singleToken.similarityScore).toBe(0);
	});

	it("detects exact copied passages and maps accurate character spans", () => {
		const userText =
			"Introductory sentence here. Machine learning algorithms are now used in various applications across healthcare. Closing remark.";
		const refText =
			"Background notes. Machine learning algorithms are now used in various applications across healthcare. Other details.";
		const corpus = [makeDoc("1", "ml.txt", refText)];

		const result = analyzeSimilarity(userText, corpus);

		expect(result.similarityScore).toBeGreaterThan(50);
		expect(result.riskLevel).toBe("high");
		expect(result.sources).toHaveLength(1);
		expect(result.sources[0].matchCount).toBe(1);
		expect(result.highlights).toHaveLength(1);

		const h = result.highlights[0];
		expect(userText.slice(h.userStart, h.userEnd)).toBe(
			"Machine learning algorithms are now used in various applications across healthcare"
		);
		expect(refText.slice(h.refStart, h.refEnd)).toBe(
			"Machine learning algorithms are now used in various applications across healthcare"
		);
	});

	it("detects multiple non-contiguous matches in the same document", () => {
		const userText =
			"First copied phrase from thesis chapter one. Completely original middle paragraph with unique ideas. Second copied phrase from thesis chapter two.";
		const refText =
			"First copied phrase from thesis chapter one. Unrelated filler. Second copied phrase from thesis chapter two.";
		const corpus = [makeDoc("1", "thesis.txt", refText)];

		const result = analyzeSimilarity(userText, corpus);
		expect(result.sources[0].matchCount).toBe(2);
		expect(result.highlights).toHaveLength(2);
	});

	it("does not exceed 100% when multiple corpus documents match the same user passage", () => {
		const shared =
			"Explainable artificial intelligence is crucial for building trust and ensuring accountability";
		const corpus = [
			makeDoc("1", "a.txt", shared),
			makeDoc("2", "b.txt", shared),
		];

		const result = analyzeSimilarity(shared, corpus);
		expect(result.similarityScore).toBe(100);
		expect(result.sources[0].similarity).toBe(100);
		expect(result.sources[1].similarity).toBe(100);
		expect(result.highlights).toHaveLength(2);
	});

	it("returns low similarity for unrelated documents", () => {
		const userText =
			"Quantum computing utilizes qubits to perform specialized mathematical computations rapidly.";
		const refText =
			"Botanical gardens preserve diverse plant species for ecological research and education.";
		const corpus = [makeDoc("1", "botany.txt", refText)];

		const result = analyzeSimilarity(userText, corpus);
		expect(result.similarityScore).toBe(0);
		expect(result.riskLevel).toBe("low");
		expect(result.highlights).toHaveLength(0);
	});
});
