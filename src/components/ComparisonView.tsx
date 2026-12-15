import { useMemo, useState } from "react";
import type {
	CorpusDocument,
	HighlightSpan,
	SourceMatch,
} from "@/types/refcheck";

interface TextSpan {
	start: number;
	end: number;
	color: string;
	sourceName: string;
}

function renderTextWithHighlights(
	text: string,
	rawHighlights: TextSpan[],
	hoveredHighlight: number | null,
	onHover: (index: number | null) => void
) {
	if (rawHighlights.length === 0) {
		return <span>{text}</span>;
	}

	const sorted = [...rawHighlights].sort((a, b) => a.start - b.start);
	const parts: React.ReactNode[] = [];
	let lastIndex = 0;

	sorted.forEach((highlight, index) => {
		const start = Math.max(highlight.start, lastIndex);
		const end = Math.max(start, highlight.end);

		if (start > lastIndex) {
			parts.push(
				<span key={`text-${index}`}>{text.substring(lastIndex, start)}</span>
			);
		}

		if (end > start) {
			parts.push(
				<span
					key={`highlight-${index}`}
					onMouseEnter={() => onHover(index)}
					onMouseLeave={() => onHover(null)}
					className="rounded-md px-1 py-0.5 cursor-pointer transition-opacity duration-200 relative"
					style={{
						background: highlight.color,
						opacity: hoveredHighlight === index ? 1 : 0.7,
					}}
					title={`Match from: ${highlight.sourceName}`}
				>
					{text.substring(start, end)}
					{hoveredHighlight === index && (
						<span className="absolute bottom-full left-1/2 -translate-x-1/2 bg-text-primary text-white px-2 py-1 rounded-md text-xs whitespace-nowrap mb-1 z-10 font-inter">
							Match from: {highlight.sourceName}
						</span>
					)}
				</span>
			);
			lastIndex = end;
		}
	});

	if (lastIndex < text.length) {
		parts.push(<span key="text-end">{text.substring(lastIndex)}</span>);
	}

	return <>{parts}</>;
}

export default function ComparisonView({
	userText,
	corpus,
	sources,
	highlights,
}: {
	userText: string;
	corpus: CorpusDocument[];
	sources: SourceMatch[];
	highlights: HighlightSpan[];
}) {
	const [hoveredUserHighlight, setHoveredUserHighlight] = useState<
		number | null
	>(null);
	const [hoveredRefHighlight, setHoveredRefHighlight] = useState<number | null>(
		null
	);

	const defaultSourceId = sources[0]?.id ?? corpus[0]?.id ?? "";
	const [selectedSourceId, setSelectedSourceId] =
		useState<string>(defaultSourceId);

	const activeSourceId = corpus.some((doc) => doc.id === selectedSourceId)
		? selectedSourceId
		: defaultSourceId;

	const selectedDoc = useMemo(
		() => corpus.find((doc) => doc.id === activeSourceId) ?? null,
		[corpus, activeSourceId]
	);

	const userHighlights = useMemo<TextSpan[]>(
		() =>
			highlights.map((h) => ({
				start: h.userStart,
				end: h.userEnd,
				color: h.color,
				sourceName: h.sourceName,
			})),
		[highlights]
	);

	const refHighlights = useMemo<TextSpan[]>(
		() =>
			highlights
				.filter((h) => h.sourceId === activeSourceId)
				.map((h) => ({
					start: h.refStart,
					end: h.refEnd,
					color: h.color,
					sourceName: h.sourceName,
				})),
		[highlights, activeSourceId]
	);

	return (
		<div className="clay-card mb-8 fade-in">
			<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
				<h2 className="text-2xl font-semibold mb-0">Side-by-Side Comparison</h2>
				{corpus.length > 0 && (
					<select
						value={activeSourceId}
						onChange={(e) => setSelectedSourceId(e.target.value)}
						className="clay-input py-1.5 px-3 text-sm font-inter max-w-xs"
						aria-label="Select reference document"
					>
						{corpus.map((doc) => {
							const match = sources.find((s) => s.id === doc.id);
							return (
								<option key={doc.id} value={doc.id}>
									{doc.name} ({match?.similarity ?? 0}%)
								</option>
							);
						})}
					</select>
				)}
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				{/* User Document */}
				<div>
					<div className="font-inter text-sm font-semibold text-text-secondary mb-2 uppercase tracking-wide">
						Your Document
					</div>
					<div className="bg-surface-elevated rounded-xl p-6 text-base leading-relaxed font-['Merriweather'] text-text-primary max-h-[600px] overflow-y-auto border border-border-light whitespace-pre-wrap">
						{renderTextWithHighlights(
							userText,
							userHighlights,
							hoveredUserHighlight,
							setHoveredUserHighlight
						)}
					</div>
				</div>

				{/* Reference Document */}
				<div>
					<div className="font-inter text-sm font-semibold text-text-secondary mb-2 uppercase tracking-wide truncate">
						Reference: {selectedDoc ? selectedDoc.name : "None"}
					</div>
					<div className="bg-surface-elevated rounded-xl p-6 text-base leading-relaxed font-['Merriweather'] text-text-primary max-h-[600px] overflow-y-auto border border-border-light whitespace-pre-wrap">
						{selectedDoc ? (
							renderTextWithHighlights(
								selectedDoc.content,
								refHighlights,
								hoveredRefHighlight,
								setHoveredRefHighlight
							)
						) : (
							<span className="text-text-tertiary">
								No reference document selected.
							</span>
						)}
					</div>
				</div>
			</div>

			{/* Legend */}
			<div className="mt-6 p-4 bg-surface-elevated rounded-xl font-inter text-sm text-text-secondary">
				<strong>Tip:</strong> Hover over highlighted text to see the source
				document. Matching segments are color-coded to help you identify which
				reference document they came from.
			</div>
		</div>
	);
}
