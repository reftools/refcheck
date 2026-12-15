import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import ComparisonView from "@/components/ComparisonView";
import type {
	CorpusDocument,
	HighlightSpan,
	SourceMatch,
} from "@/types/refcheck";

const corpus: CorpusDocument[] = [
	{
		id: "doc-1",
		name: "paper-a.txt",
		content: "Alpha beta gamma delta epsilon.",
		wordCount: 5,
		addedAt: "2026-12-15T00:00:00.000Z",
	},
	{
		id: "doc-2",
		name: "paper-b.txt",
		content: "Zeta eta theta iota kappa.",
		wordCount: 5,
		addedAt: "2026-12-15T00:00:00.000Z",
	},
];

const sources: SourceMatch[] = [
	{
		id: "doc-1",
		name: "paper-a.txt",
		similarity: 50,
		matchCount: 1,
		color: "#FF6B6B",
	},
	{
		id: "doc-2",
		name: "paper-b.txt",
		similarity: 40,
		matchCount: 1,
		color: "#4ECDC4",
	},
];

describe("ComparisonView", () => {
	it("safely renders overlapping/unsorted spans and switches reference documents", async () => {
		const user = userEvent.setup();
		const userText = "Alpha beta gamma delta epsilon and Zeta eta theta.";

		// Intentionally unsorted & overlapping on userText
		const highlights: HighlightSpan[] = [
			{
				sourceId: "doc-2",
				sourceName: "paper-b.txt",
				color: "#4ECDC4",
				userStart: 11,
				userEnd: 49,
				refStart: 0,
				refEnd: 19,
			},
			{
				sourceId: "doc-1",
				sourceName: "paper-a.txt",
				color: "#FF6B6B",
				userStart: 0,
				userEnd: 30,
				refStart: 0,
				refEnd: 30,
			},
		];

		render(
			<ComparisonView
				userText={userText}
				corpus={corpus}
				sources={sources}
				highlights={highlights}
			/>
		);

		// Default selection is top source (paper-a.txt): appears in both user & reference panes
		expect(screen.getByText("Reference: paper-a.txt")).toBeInTheDocument();
		expect(screen.getAllByTitle("Match from: paper-a.txt")).toHaveLength(2);

		// Switch to paper-b.txt: paper-a.txt only in user pane, paper-b.txt in both
		const select = screen.getByLabelText("Select reference document");
		await user.selectOptions(select, "doc-2");

		expect(screen.getByText("Reference: paper-b.txt")).toBeInTheDocument();
		expect(screen.getAllByTitle("Match from: paper-a.txt")).toHaveLength(1);
		expect(screen.getAllByTitle("Match from: paper-b.txt")).toHaveLength(2);
	});
});
