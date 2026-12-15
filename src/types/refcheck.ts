export interface CorpusDocument {
	id: string;
	name: string;
	content: string;
	wordCount: number;
	addedAt: string;
}

export interface HighlightSpan {
	sourceId: string;
	sourceName: string;
	color: string;
	userStart: number;
	userEnd: number;
	refStart: number;
	refEnd: number;
}

export interface SourceMatch {
	id: string;
	name: string;
	similarity: number;
	matchCount: number;
	color: string;
}

export interface AnalysisResult {
	similarityScore: number;
	riskLevel: "low" | "medium" | "high";
	sources: SourceMatch[];
	highlights: HighlightSpan[];
	analyzedAt: string;
}

export interface SimilarityWorkerRequest {
	requestId: string;
	userText: string;
	corpus: CorpusDocument[];
}

export interface SimilarityWorkerResponse {
	requestId: string;
	result?: AnalysisResult;
	error?: string;
}
