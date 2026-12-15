import { afterEach, describe, expect, it, vi } from "vitest";
import type { CorpusDocument } from "@/types/refcheck";

const sampleCorpus: CorpusDocument[] = [
	{
		id: "doc-1",
		name: "ref.txt",
		content: "Machine learning algorithms are now used in various applications",
		wordCount: 9,
		addedAt: "2026-12-15T00:00:00.000Z",
	},
];

describe("runSimilarityAnalysis", () => {
	const originalWorker = globalThis.Worker;

	afterEach(() => {
		globalThis.Worker = originalWorker;
		vi.resetModules();
	});

	it("falls back to synchronous engine when Worker is unavailable", async () => {
		// @ts-expect-error testing missing Worker global
		delete globalThis.Worker;
		const { runSimilarityAnalysis } =
			await import("@/lib/similarity/analyzeClient");

		const result = await runSimilarityAnalysis(
			"Machine learning algorithms are now used in various applications",
			sampleCorpus
		);
		expect(result.similarityScore).toBe(100);
		expect(result.sources).toHaveLength(1);
	});

	it("correlates requestId and resolves/rejects via Worker messages", async () => {
		type Listener = (ev: MessageEvent | ErrorEvent) => void;
		const listeners: Record<string, Listener[]> = {
			message: [],
			error: [],
		};

		class MockWorker {
			addEventListener(type: string, cb: Listener) {
				listeners[type].push(cb);
			}
			removeEventListener(type: string, cb: Listener) {
				listeners[type] = listeners[type].filter((l) => l !== cb);
			}
			postMessage(payload: { requestId: string }) {
				// Ignore unrelated requestId first
				listeners.message.forEach((cb) =>
					cb({
						data: { requestId: "other-id", error: "should ignore" },
					} as MessageEvent)
				);
				// Reply with matching requestId
				listeners.message.forEach((cb) =>
					cb({
						data: {
							requestId: payload.requestId,
							result: {
								similarityScore: 42,
								riskLevel: "medium",
								sources: [],
								highlights: [],
								analyzedAt: "2026-12-15T00:00:00.000Z",
							},
						},
					} as MessageEvent)
				);
			}
		}

		globalThis.Worker = MockWorker as unknown as typeof Worker;
		const { runSimilarityAnalysis } =
			await import("@/lib/similarity/analyzeClient");

		const result = await runSimilarityAnalysis("test", sampleCorpus);
		expect(result.similarityScore).toBe(42);
		expect(result.riskLevel).toBe("medium");
	});
});
