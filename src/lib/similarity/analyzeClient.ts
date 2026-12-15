import { analyzeSimilarity } from "@/lib/similarity/engine";
import type {
	AnalysisResult,
	CorpusDocument,
	SimilarityWorkerRequest,
	SimilarityWorkerResponse,
} from "@/types/refcheck";

let workerInstance: Worker | null = null;

function getWorker(): Worker | null {
	if (typeof Worker === "undefined") {
		return null;
	}
	if (!workerInstance) {
		workerInstance = new Worker(
			new URL("../../workers/similarity.worker.ts", import.meta.url),
			{ type: "module" }
		);
	}
	return workerInstance;
}

export function runSimilarityAnalysis(
	userText: string,
	corpus: CorpusDocument[]
): Promise<AnalysisResult> {
	const worker = getWorker();
	if (!worker) {
		return Promise.resolve(analyzeSimilarity(userText, corpus));
	}

	const requestId = crypto.randomUUID();

	return new Promise((resolve, reject) => {
		const handleMessage = (event: MessageEvent<SimilarityWorkerResponse>) => {
			if (event.data.requestId !== requestId) return;
			cleanup();
			if (event.data.error) {
				reject(new Error(event.data.error));
			} else if (event.data.result) {
				resolve(event.data.result);
			} else {
				reject(new Error("Empty response from similarity worker"));
			}
		};

		const handleError = (event: ErrorEvent) => {
			cleanup();
			reject(new Error(event.message || "Similarity worker failed"));
		};

		const cleanup = () => {
			worker.removeEventListener("message", handleMessage);
			worker.removeEventListener("error", handleError);
		};

		worker.addEventListener("message", handleMessage);
		worker.addEventListener("error", handleError);

		const payload: SimilarityWorkerRequest = {
			requestId,
			userText,
			corpus,
		};
		worker.postMessage(payload);
	});
}
