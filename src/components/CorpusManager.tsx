import { useRef, useState } from "react";
import { ChevronDown, Plus, FileText, Trash2 } from "lucide-react";
import type { CorpusDocument } from "@/types/refcheck";

const MAX_RECOMMENDED_WORDS = 50000;

export default function CorpusManager({
	documents,
	onAddFiles,
	onDelete,
}: {
	documents: CorpusDocument[];
	onAddFiles: (files: FileList) => Promise<void>;
	onDelete: (id: string) => Promise<void>;
}) {
	const [isExpanded, setIsExpanded] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const totalWords = documents.reduce((sum, doc) => sum + doc.wordCount, 0);
	const storagePercent = Math.min(
		(totalWords / MAX_RECOMMENDED_WORDS) * 100,
		100
	);

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = e.target.files;
		if (files && files.length > 0) {
			await onAddFiles(files);
			e.target.value = "";
		}
	};

	const formatDate = (isoString: string) => {
		const date = new Date(isoString);
		return Number.isNaN(date.getTime())
			? isoString
			: date.toISOString().slice(0, 10);
	};

	return (
		<div className="clay-card mb-8">
			{/* Header - clickable only on desktop */}
			<div
				className="flex justify-between items-center lg:cursor-pointer"
				onClick={() => setIsExpanded(!isExpanded)}
			>
				<div>
					<h2 className="text-2xl font-semibold mb-1">Reference Corpus</h2>
					<p className="font-inter text-sm text-text-secondary mb-0">
						{documents.length}{" "}
						{documents.length === 1 ? "document" : "documents"} stored locally
					</p>
				</div>
				{/* Chevron - only visible on desktop */}
				<ChevronDown
					className={`hidden lg:block w-6 h-6 text-primary transition-transform duration-300 ${
						isExpanded ? "rotate-180" : ""
					}`}
				/>
			</div>

			{/* Content - always visible on mobile, collapsible on desktop */}
			<div className={`mt-6 ${isExpanded ? "lg:block" : "lg:hidden"}`}>
				<input
					ref={fileInputRef}
					type="file"
					accept=".txt,.md"
					multiple
					onChange={handleFileChange}
					className="hidden"
				/>

				{/* Upload Button */}
				<button
					type="button"
					className="clay-button btn-primary w-full justify-center mb-6"
					onClick={(e) => {
						e.stopPropagation();
						fileInputRef.current?.click();
					}}
				>
					<Plus className="w-5 h-5" />
					Add Reference Document (.txt, .md)
				</button>

				{/* Storage Usage */}
				<div className="mb-6">
					<div className="flex justify-between mb-2">
						<span className="font-inter text-sm text-text-secondary">
							Corpus Size
						</span>
						<span className="font-inter text-sm text-text-secondary font-medium">
							{totalWords.toLocaleString()} /{" "}
							{MAX_RECOMMENDED_WORDS.toLocaleString()} words
						</span>
					</div>
					<div className="w-full h-2 bg-surface-elevated rounded overflow-hidden">
						<div
							className={`h-full rounded transition-all duration-300 ${
								storagePercent > 80 ? "bg-status-high" : "bg-primary"
							}`}
							style={{ width: `${storagePercent}%` }}
						/>
					</div>
				</div>

				{/* Document List */}
				{documents.length === 0 ? (
					<div className="bg-surface-elevated border border-dashed border-border rounded-xl p-6 text-center text-sm text-text-tertiary font-inter">
						No reference documents yet. Add `.txt` or `.md` papers to compare
						your document against.
					</div>
				) : (
					<div className="flex flex-col gap-2">
						{documents.map((doc) => (
							<div
								key={doc.id}
								className="bg-surface-elevated border border-border-light rounded-xl p-4 flex justify-between items-center transition-all duration-200 hover:bg-white hover:border-border"
							>
								<div className="flex-1 min-w-0 pr-2">
									<div className="font-inter text-base font-medium text-text-primary mb-1 flex items-center gap-2 truncate">
										<FileText className="w-4 h-4 shrink-0" />
										<span className="truncate">{doc.name}</span>
									</div>
									<div className="font-inter text-xs text-text-tertiary">
										{doc.wordCount.toLocaleString()} words • Added{" "}
										{formatDate(doc.addedAt)}
									</div>
								</div>
								<button
									type="button"
									onClick={(e) => {
										e.stopPropagation();
										void onDelete(doc.id);
									}}
									className="p-2 rounded-lg transition-colors duration-200 hover:bg-status-high-bg text-status-high shrink-0"
									title="Delete document"
								>
									<Trash2 className="w-5 h-5" />
								</button>
							</div>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
