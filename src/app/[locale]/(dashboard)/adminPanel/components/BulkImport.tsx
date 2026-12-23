"use client"

import { useState } from "react"
import { getMissing, type ImportProfessor } from "@/lib/importProfessor";

type ImportResult = {
    tsuId: number;
    name: string;
    status: "added" | "exists" | "error";
    reason: string;
}

const BATCH_SIZE = 20


export default function BulkImport() {


    const [professors, setProfessors] = useState<ImportProfessor[]>([]);
    const [error, setError] = useState("");
    const [results, setResults] = useState<ImportResult[]>([]);
    const [saving, setSaving] = useState(false);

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
    };

    const checked = professors.map((p) => ({ ...p, missing: getMissing(p) }));
    const ready = checked.filter((p) => p.missing.length === 0);
    const incomplete = checked.filter((p) => p.missing.length > 0);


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
    return (
        <div className="bg-bg2 border border-border rounded-2xl p-6 flex flex-col gap-6">
            <div>
                <h2 className="text-xl font-bold text-text">Bulk Import</h2>
                <p className="text-sm text-text2">
                    Choose import.json to preview it. Nothing is saved yet
                </p>
            </div>
            <input type="file"
                accept=".json"
                onChange={handleFile}
                className="text-sm text-text cursor-pointer"
            />

            {error && <p className="text-sm text-red">{error}</p>}

            {professors.length > 0 && (
                <>
                    <section className="">
                        <h3 className="font-bold text-text mb-12">
                            ⚠️ Incomplete ({incomplete.length})
                        </h3>
                        <ul className="divide-y divide-border">
                            {incomplete.map((p) => (
                                <li className="py-2 text-sm text-text" key={p.tsuId}>
                                    {p.firstName} {p.lastName}
                                    <span className="text-text3"> — {p.missing.join(", ")}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section>
                        <h3 className="font-bold text-text mb-2">
                            ✅ Ready {ready.length}
                        </h3>
                        <ul className="divide-y divide-border">
                            {ready.map((p) => (
                                <li key={p.tsuId} className="py-2 text-sm text-text">
                                    {p.firstName} {p.lastName}
                                    <span className="text-text3"> — {p.department}</span>
                                    <p className="text-xs text-text2">{p.courses.join(" • ")}</p>
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}

            <div className="flex gap-3">
                <button
                    type="button"
                    disabled={saving || ready.length === 0}
                    onClick={() => importProfessors(ready.slice(0, 2))}
                    className="px-4 py-2 rounded-xl border border-border text-sm text-text cursor-pointer disabled:opacity-50"
                >
                    Test with 2
                </button>
                <button
                    type="button"
                    disabled={saving || ready.length === 0}
                    onClick={() => importProfessors(ready)}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-sm cursor-pointer disabled:opacity-50"
                >
                    {saving ? "Saving" : `Add all ready (${ready.length})`}
                </button>
            </div>

            {
                results.length > 0 && (
                    <section>
                        <h3 className="font-bold text-text mb-2">
                            Added: {count("added")} | Already exists: {count("exists")} | Error: {count("error")}
                        </h3>
                        <ul className="divide-y divide-border">
                            {results.filter((r) => r.status !== "added").map((r) => (
                                <li key={r.tsuId} className="p-2 text-sm text-text">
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