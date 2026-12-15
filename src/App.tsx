import { useEffect, useState } from "react";
import { ChartNetwork } from "lucide-react";
import Header from "@/components/Header";
import DocumentInput from "@/components/DocumentInput";
import CorpusManager from "@/components/CorpusManager";
import AnalyzeButton from "@/components/AnalyzeButton";
import SummaryReport from "@/components/SummaryReport";
import SourceBreakdown from "@/components/SourceBreakdown";
import ComparisonView from "@/components/ComparisonView";
import ExportButton from "@/components/ExportButton";
import MobileStepper from "@/components/MobileStepper";
import StepNavigation from "@/components/StepNavigation";
import {
	addCorpusDocument,
	deleteCorpusDocument,
	getAllCorpusDocuments,
} from "@/lib/storage/corpusDb";
import { runSimilarityAnalysis } from "@/lib/similarity/analyzeClient";
import type { AnalysisResult, CorpusDocument } from "@/types/refcheck";

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

export default function App() {
	const [documentText, setDocumentText] = useState("");
	const [corpus, setCorpus] = useState<CorpusDocument[]>([]);
	const [isAnalyzing, setIsAnalyzing] = useState(false);
	const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
		null
	);
	const [analysisError, setAnalysisError] = useState<string | null>(null);

	// Mobile stepper state
	const [currentStep, setCurrentStep] = useState(1);
	const totalSteps = 3;

	useEffect(() => {
		let mounted = true;
		getAllCorpusDocuments()
			.then((docs) => {
				if (mounted) {
					setCorpus(docs);
				}
			})
			.catch((err) => {
				console.error("Failed to load corpus from IndexedDB:", err);
			});
		return () => {
			mounted = false;
		};
	}, []);

	const handleAddCorpusFiles = async (files: FileList) => {
		const added: CorpusDocument[] = [];
		for (const file of Array.from(files)) {
			if (
				file.type === "text/plain" ||
				file.name.endsWith(".txt") ||
				file.name.endsWith(".md")
			) {
				const content = await file.text();
				const saved = await addCorpusDocument(file.name, content);
				added.push(saved);
			}
		}
		if (added.length > 0) {
			setCorpus((prev) => [...added, ...prev]);
		}
	};

	const handleDeleteCorpusDoc = async (id: string) => {
		await deleteCorpusDocument(id);
		setCorpus((prev) => prev.filter((doc) => doc.id !== id));
	};

	const handleAnalyze = async () => {
		if (!documentText.trim() || corpus.length === 0) return;

		setIsAnalyzing(true);
		setAnalysisError(null);

		try {
			const result = await runSimilarityAnalysis(documentText, corpus);
			setAnalysisResult(result);
			setCurrentStep(3);
		} catch (err) {
			setAnalysisError(
				err instanceof Error ? err.message : "Failed to analyze document."
			);
		} finally {
			setIsAnalyzing(false);
		}
	};

	const handleExport = (format: "json" | "html") => {
		if (!analysisResult) return;

		if (format === "json") {
			const data = {
				similarityScore: analysisResult.similarityScore,
				riskLevel: analysisResult.riskLevel,
				sources: analysisResult.sources,
				highlightsCount: analysisResult.highlights.length,
				analyzedAt: analysisResult.analyzedAt,
			};
			const blob = new Blob([JSON.stringify(data, null, 2)], {
				type: "application/json",
			});
			downloadBlob(blob, `similarity-report-${Date.now()}.json`);
			return;
		}

		const rows = analysisResult.sources
			.map(
				(s) =>
					`<tr><td>${escapeHtml(s.name)}</td><td>${s.similarity}%</td><td>${s.matchCount}</td></tr>`
			)
			.join("");

		const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>RefCheck Similarity Report</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 800px; margin: 2rem auto; padding: 0 1rem; color: #1f2937; }
  h1 { margin-bottom: 0.25rem; }
  .score { font-size: 2.5rem; font-weight: 700; color: #2563eb; margin: 1rem 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
  th, td { border: 1px solid #e5e7eb; padding: 0.6rem; text-align: left; }
  th { background: #f9fafb; }
</style>
</head>
<body>
  <h1>RefCheck Similarity Report</h1>
  <p>Generated: ${escapeHtml(analysisResult.analyzedAt)}</p>
  <div class="score">${analysisResult.similarityScore}% (${escapeHtml(analysisResult.riskLevel.toUpperCase())})</div>
  <h2>Source Breakdown</h2>
  <table>
    <thead><tr><th>Source</th><th>Similarity</th><th>Matching Segments</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

		const blob = new Blob([html], { type: "text/html" });
		downloadBlob(blob, `similarity-report-${Date.now()}.html`);
	};

	const canGoNext = () => {
		if (currentStep === 1) return documentText.trim().length > 0;
		if (currentStep === 2) return corpus.length > 0;
		return false;
	};

	const handleNext = () => {
		if (currentStep < totalSteps && canGoNext()) {
			if (currentStep === 2) {
				void handleAnalyze();
			} else {
				setCurrentStep(currentStep + 1);
			}
		}
	};

	const handleBack = () => {
		if (currentStep > 1) {
			setCurrentStep(currentStep - 1);
		}
	};

	const getStepTitle = (step: number) => {
		switch (step) {
			case 1:
				return "Input Document";
			case 2:
				return "Manage Corpus";
			case 3:
				return "View Results";
			default:
				return "";
		}
	};

	const canAnalyze = Boolean(documentText.trim()) && corpus.length > 0;

	return (
		<div className="h-screen flex flex-col overflow-hidden bg-bg">
			{/* Mobile: Stepper Header */}
			<MobileStepper
				currentStep={currentStep}
				totalSteps={totalSteps}
				onStepChange={setCurrentStep}
				showResults={analysisResult !== null}
				getStepTitle={getStepTitle}
			/>

			{/* Main Content Area */}
			<div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 px-4 sm:px-6 lg:px-8 py-6 overflow-hidden">
				{/* Left Column: Input & Corpus */}
				<div className="flex flex-col gap-4 overflow-auto px-3 py-3">
					<div className="hidden lg:block">
						<Header />
					</div>

					{/* Step 1: Document Input (Mobile) */}
					<div className={`${currentStep === 1 ? "block" : "hidden"} lg:block`}>
						<DocumentInput onTextChange={setDocumentText} />
					</div>

					{/* Step 2: Corpus Manager (Mobile) */}
					<div className={`${currentStep === 2 ? "block" : "hidden"} lg:block`}>
						<CorpusManager
							documents={corpus}
							onAddFiles={handleAddCorpusFiles}
							onDelete={handleDeleteCorpusDoc}
						/>
					</div>

					{/* Desktop: Sticky Analyze Button */}
					<div className="hidden lg:block sticky bottom-0 bg-bg pt-4 pb-2">
						<AnalyzeButton
							onClick={() => void handleAnalyze()}
							disabled={!canAnalyze}
							isLoading={isAnalyzing}
						/>
						{!corpus.length && (
							<p className="font-inter text-xs text-text-tertiary text-center mt-2 mb-0">
								Add at least one reference document in Reference Corpus to
								enable analysis.
							</p>
						)}
						{analysisError && (
							<p className="font-inter text-xs text-status-high text-center mt-2 mb-0">
								{analysisError}
							</p>
						)}
					</div>
				</div>

				{/* Right Column: Results */}
				<div className="flex flex-col h-full overflow-hidden">
					{/* Step 3: Results (Mobile) */}
					<div
						className={`${
							currentStep === 3 ? "block" : "hidden"
						} lg:block overflow-y-auto px-3 py-3 h-full`}
					>
						{analysisResult ? (
							<div className="space-y-4">
								<SummaryReport
									similarityScore={analysisResult.similarityScore}
									riskLevel={analysisResult.riskLevel}
								/>

								<SourceBreakdown sources={analysisResult.sources} />

								<ComparisonView
									userText={documentText}
									corpus={corpus}
									sources={analysisResult.sources}
									highlights={analysisResult.highlights}
								/>

								<ExportButton onExport={handleExport} />
							</div>
						) : (
							<div className="hidden lg:flex clay-card h-full items-center justify-center">
								<div className="text-center text-text-tertiary">
									<ChartNetwork className="w-16 h-16 mb-4 text-text-tertiary mx-auto" />
									<h3 className="text-xl font-semibold mb-2 text-text-secondary">
										Results will appear here
									</h3>
									<p className="text-sm">
										Submit a document, add reference files, and click "Analyze
										Document" to see similarity results
									</p>
								</div>
							</div>
						)}
					</div>
				</div>
			</div>

			{/* Mobile: Navigation Buttons */}
			<StepNavigation
				currentStep={currentStep}
				totalSteps={totalSteps}
				canGoNext={canGoNext()}
				isAnalyzing={isAnalyzing}
				onNext={handleNext}
				onBack={handleBack}
				onEditDocument={() => setCurrentStep(1)}
			/>
		</div>
	);
}
