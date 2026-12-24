"use client"

import { useState } from "react"
import { getMissing, type ImportProfessor } from "@/lib/importProfessor";
import AddProfessorForm from "./AddProfessorForm";

type ImportResult = {
    tsuId: number;
    name: string;
    status: "added" | "exists" | "error";
    reason: string;
}

const BATCH_SIZE = 20

const clean = (value?: string | null) =>
    !value || value.startsWith("REVIEW") ? "" : value;


export default function BulkImport() {


    const [professors, setProfessors] = useState<ImportProfessor[]>([]);
    const [error, setError] = useState("");
    const [results, setResults] = useState<ImportResult[]>([]);
    const [saving, setSaving] = useState(false);
    const [editing, setEditing] = useState<ImportProfessor | null>(null);
    const [doneIds, setDoneIds] = useState<number[]>([]);


    const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError("");
        setProfessors([]);

        try {
            const data = JSON.parse(await file.text());
            if (!Array.isArray(data)) throw new Error("Not a list");
            setProfessors(data);
        }
        catch (error) {
            setError("This  file is not a valid import.json");
        }

        try {
            const res = await fetch("/api/bulkImport");
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);
            setDoneIds(data.ids);
        }
        catch {
            setError("Could not check saved professors");
        }
    };

    const checked = professors.map((p) => ({ ...p, missing: getMissing(p) }));
    const ready = checked.filter((p) => p.missing.length === 0 && !doneIds.includes(p.tsuId));
    const incomplete = checked.filter((p) => p.missing.length > 0 && !doneIds.includes(p.tsuId));

    const importProfessors = async (list: ImportProfessor[]) => {
        setSaving(true);
        setError("");
        setResults([]);



        try {
            for (let i = 0; i < list.length; i += BATCH_SIZE) {
                const res = await fetch("/api/bulkImport", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ professors: list.slice(i, i + BATCH_SIZE) })
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.message);
                setResults((prev) => [...prev, ...data.results]);
            }
        }
        catch (error) {
            setError(error instanceof Error ? error.message : "Import failed");
        }
        finally {
            setSaving(false);
        }
    };

    const count = (status: ImportResult["status"]) => results.filter((r) => r.status === status).length;

    if (editing) {
        return (
            <div>
                <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="mb-4 px-4 py-2 rounded-xl border border-border bg-bg2 text-sm font-medium text-primary cursor-pointer hover:bg-primary-dim transition-colors"
                >
                    Back to list
                </button>
                <AddProfessorForm
                    initial={{
                        tsuId: editing.tsuId,
                        firstName: clean(editing.firstName),
                        lastName: clean(editing.lastName),
                        email: editing.emailGuessed ? "" : clean(editing.email),
                        faculty: clean(editing.faculty),
                        department: clean(editing.department),
                        title: clean(editing.title),
                        courses: editing.courses ?? [],
                    }}
                    onSaved={() => {
                        setDoneIds((prev) => [...prev, editing.tsuId])
                        setEditing(null);
                    }}
                />
            </div>

        )
    }


    return (
        <div className="bg-bg2 border border-border rounded-2xl p-6 flex flex-col gap-6">
            <div>
                <h2 className="text-xl font-bold text-text">Bulk Import</h2>
                <p className="text-sm text-text2 mt-1">
                    Choose import.json to preview it. Nothing is saved yet
                </p>
            </div>
            <input type="file"
                accept=".json"
                onChange={handleFile}
                className="w-full rounded-2xl border-2 border-dashed border-border bg-bg3 p-4 text-sm text-text2 cursor-pointer hover:border-primary-mid transition-colors file:mr-4 file:rounded-xl file:border-0 file:bg-primary-dim file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary file:cursor-pointer"
            />

            {error && <p className="rounded-xl border border-red/30 bg-red/10 px-4 py-3 text-sm text-red">{error}</p>}

            {professors.length > 0 && (
                <>
                    <section className="rounded-2xl border border-border overflow-hidden">
                        <h3 className="font-bold text-text bg-amber-dim dark:bg-amber/10 border-b border-border px-4 py-3">
                            ⚠️ Incomplete ({incomplete.length})
                        </h3>
                        <ul className="divide-y divide-border max-h-96 overflow-y-auto">
                            {incomplete.map((p) => (
                                <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-text hover:bg-bg3 transition-colors" key={p.tsuId}>
                                    <div className="min-w-0">
                                        <p className="font-medium">{p.firstName} {p.lastName}</p>
                                        <p className="text-xs text-text3 mt-0.5">{p.missing.join(", ")}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setEditing(p)}
                                        className="shrink-0 rounded-lg bg-primary-dim px-3 py-1.5 text-xs font-medium text-primary cursor-pointer hover:opacity-80 transition-opacity">Complete</button>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-2xl border border-border overflow-hidden">
                        <h3 className="font-bold text-text bg-green-dim dark:bg-green/10 border-b border-border px-4 py-3">
                            ✅ Ready {ready.length}
                        </h3>
                        <ul className="divide-y divide-border max-h-96 overflow-y-auto">
                            {ready.map((p) => (
                                <li key={p.tsuId} className="px-4 py-3 text-sm text-text hover:bg-bg3 transition-colors">
                                    <p className="font-medium">{p.firstName} {p.lastName}</p>
                                    <p className="text-xs text-text3 mt-0.5">{p.department}</p>
                                    <p className="text-xs text-text2 mt-1">{p.courses.join(" • ")}</p>
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}

            <div className="flex flex-col sm:flex-row sm:justify-end gap-3 border-t border-border pt-4">
                <button
                    type="button"
                    disabled={saving || ready.length === 0}
                    onClick={() => importProfessors(ready.slice(0, 2))}
                    className="px-5 py-2.5 rounded-xl border border-border text-sm font-medium text-text cursor-pointer hover:bg-bg3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Test with 2
                </button>
                <button
                    type="button"
                    disabled={saving || ready.length === 0}
                    onClick={() => importProfessors(ready)}
                    className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-medium cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {saving ? "Saving" : `Add all ready (${ready.length})`}
                </button>
            </div>

            {
                results.length > 0 && (
                    <section className="rounded-2xl border border-border overflow-hidden">
                        <h3 className="font-bold text-text bg-bg3 px-4 py-3">
                            Added: {count("added")} | Already exists: {count("exists")} | Error: {count("error")}
                        </h3>
                        <ul className="divide-y divide-border max-h-96 overflow-y-auto">
                            {results.filter((r) => r.status !== "added").map((r) => (
                                <li key={r.tsuId} className="border-t border-border px-4 py-3 text-sm text-text">
                                    {r.name} <span className="text-text3"> ({r.status}: {r.reason})</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                )
            }
        </div>
    )
}