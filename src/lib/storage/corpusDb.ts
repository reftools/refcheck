import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { CorpusDocument } from "@/types/refcheck";

interface RefCheckDBSchema extends DBSchema {
	corpus: {
		key: string;
		value: CorpusDocument;
		indexes: { "by-addedAt": string };
	};
}

const DB_NAME = "refcheck-db";
const DB_VERSION = 1;
const STORE_NAME = "corpus";

let dbPromise: Promise<IDBPDatabase<RefCheckDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<RefCheckDBSchema>> {
	if (!dbPromise) {
		dbPromise = openDB<RefCheckDBSchema>(DB_NAME, DB_VERSION, {
			upgrade(db) {
				if (!db.objectStoreNames.contains(STORE_NAME)) {
					const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
					store.createIndex("by-addedAt", "addedAt");
				}
			},
		});
	}
	return dbPromise;
}

export function countWords(text: string): number {
	const trimmed = text.trim();
	return trimmed ? trimmed.split(/\s+/).length : 0;
}

export async function getAllCorpusDocuments(): Promise<CorpusDocument[]> {
	const db = await getDb();
	const docs = await db.getAll(STORE_NAME);
	return docs.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export async function addCorpusDocument(
	name: string,
	content: string
): Promise<CorpusDocument> {
	const db = await getDb();
	const doc: CorpusDocument = {
		id: crypto.randomUUID(),
		name,
		content,
		wordCount: countWords(content),
		addedAt: new Date().toISOString(),
	};
	await db.put(STORE_NAME, doc);
	return doc;
}

export async function deleteCorpusDocument(id: string): Promise<void> {
	const db = await getDb();
	await db.delete(STORE_NAME, id);
}

export async function clearCorpusDocuments(): Promise<void> {
	const db = await getDb();
	await db.clear(STORE_NAME);
}
