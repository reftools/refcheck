import { analyzeSimilarity } from "@/lib/similarity/engine";
import type {
	SimilarityWorkerRequest,
	SimilarityWorkerResponse,
} from "@/types/refcheck";

self.onmessage = (event: MessageEvent<SimilarityWorkerRequest>) => {
	const { requestId, userText, corpus } = event.data;

	try {
		const result = analyzeSimilarity(userText, corpus);
		const response: SimilarityWorkerResponse = { requestId, result };
		self.postMessage(response);
	} catch (error) {
		const response: SimilarityWorkerResponse = {
			requestId,
			error: error instanceof Error ? error.message : "Unknown analysis error",
		};
		self.postMessage(response);
	}
};
