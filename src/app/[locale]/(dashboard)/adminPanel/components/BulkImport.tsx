"use client"

import { useState } from "react"
import { getMissing, type ImportProfessor } from "@/lib/importProfessor";


export default function BulkImport() {


    const [professors, setProfessors] = useState<ImportProfessor[]>([]);
    const [error, setError] = useState("");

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



        </div>
    )
}