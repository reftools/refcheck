import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { clearCorpusDocuments } from "@/lib/storage/corpusDb";

describe("App integration", () => {
	beforeEach(async () => {
		await clearCorpusDocuments();
		// Mock URL.createObjectURL / revokeObjectURL for export tests
		globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-url");
		globalThis.URL.revokeObjectURL = vi.fn();
		HTMLAnchorElement.prototype.click = vi.fn();
	});

	it("uploads a reference file, analyzes submitted text, displays results, and exports reports", async () => {
		const user = userEvent.setup();
		const { container } = render(<App />);

		const sharedSentence =
			"Explainable artificial intelligence is crucial for building trust and ensuring accountability";

		// Upload a reference document into IndexedDB via CorpusManager
		const fileInput = container.querySelector(
			'input[type="file"][multiple]'
		) as HTMLInputElement;
		expect(fileInput).toBeTruthy();

		const refFile = new File([sharedSentence], "ethics-paper.txt", {
			type: "text/plain",
		});
		if (!refFile.text) {
			refFile.text = async () => sharedSentence;
		}
		await user.upload(fileInput, refFile);

		await waitFor(() => {
			expect(screen.getByText("1 document stored locally")).toBeInTheDocument();
		});
		expect(screen.getByText("ethics-paper.txt")).toBeInTheDocument();

		// Enter matching text in DocumentInput
		const textarea = screen.getByLabelText("Or paste your text:");
		await user.type(textarea, sharedSentence);

		// Run analysis
		const analyzeBtn = screen.getByRole("button", {
			name: /analyze document/i,
		});
		expect(analyzeBtn).toBeEnabled();
		await user.click(analyzeBtn);

		// Verify results appear
		await waitFor(() => {
			expect(screen.getByText("Similarity Summary")).toBeInTheDocument();
		});
		expect(screen.getAllByText("100%").length).toBeGreaterThanOrEqual(1);
		expect(screen.getByText("High Similarity")).toBeInTheDocument();
		expect(screen.getByText("Source Breakdown")).toBeInTheDocument();
		expect(screen.getByText("Side-by-Side Comparison")).toBeInTheDocument();

		// Export JSON & HTML
		const exportBtn = screen.getByRole("button", { name: /export report/i });
		await user.click(exportBtn);
		await user.click(screen.getByRole("button", { name: /export as json/i }));
		expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);

		await user.click(exportBtn);
		await user.click(screen.getByRole("button", { name: /export as html/i }));
		expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(2);
	});
});
