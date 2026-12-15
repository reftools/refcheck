import { beforeEach, describe, expect, it } from "vitest";
import {
	addCorpusDocument,
	clearCorpusDocuments,
	countWords,
	deleteCorpusDocument,
	getAllCorpusDocuments,
} from "@/lib/storage/corpusDb";

describe("countWords", () => {
	it("counts whitespace-separated words and handles empty strings", () => {
		expect(countWords("")).toBe(0);
		expect(countWords("   \n\t  ")).toBe(0);
		expect(countWords("one two   three\nfour")).toBe(4);
	});
});

describe("corpusDb", () => {
	beforeEach(async () => {
		await clearCorpusDocuments();
	});

	it("stores, retrieves (newest first), deletes, and clears documents", async () => {
		const first = await addCorpusDocument("first.txt", "alpha beta gamma");
		await new Promise((r) => setTimeout(r, 10));
		const second = await addCorpusDocument("second.md", "delta epsilon");

		expect(first.wordCount).toBe(3);
		expect(second.wordCount).toBe(2);

		const list = await getAllCorpusDocuments();
		expect(list.map((d) => d.name)).toEqual(["second.md", "first.txt"]);

		await deleteCorpusDocument(first.id);
		const afterDelete = await getAllCorpusDocuments();
		expect(afterDelete.map((d) => d.name)).toEqual(["second.md"]);

		await clearCorpusDocuments();
		const afterClear = await getAllCorpusDocuments();
		expect(afterClear).toEqual([]);
	});
});
