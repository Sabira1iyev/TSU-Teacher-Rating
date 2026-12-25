"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { useEffect } from "react";
// mock data removed
import { getInitials, formatRating, getRatingColor } from "@/lib/utils";
import {
  SEMESTERS,
  CRITERIS_LABELS,
  FACULTY_COLORS,
  DEFAULT_FACULTY_COLOR,
} from "@/lib/constants";
import { ReviewForm } from "@/types/review";
import { useUser } from "@/context/UserContext";
import { useTranslations } from "next-intl";

const INITIAL_VISIBLE = 20;
const LOAD_MORE = 20;

function RatePageContent() {
  const { user } = useUser();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const professorId = searchParams.get("professorId");
  const [professor, setProfessor] = useState<any>(null);
  const [allProfessors, setAllProfessors] = useState<any[]>([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const [tags, setTags] = useState<string[]>([]);
  const tDash = useTranslations("Common");
  const tTitlesRaw = useTranslations("Titles");
  const tTitles = (title?: string | null) => {
    const key = (title ?? "").replace(/\./g, "");
    return key && tTitlesRaw.has(key) ? tTitlesRaw(key) : (title ?? "");
  };
  const rules = useTranslations("Rules");
  const buttons = useTranslations("Buttons");
  const rateProf = useTranslations("rateProf");
  const profId = useTranslations("ProfId");
  const profTags = useTranslations("Tags");
  const sidebar = useTranslations("Sidebar");
  const faculties = useTranslations("Faculties");
  const label = useTranslations("Label");
  const errorSuccess = useTranslations("ErrorSuccess")


  const [form, setForm] = useState<ReviewForm>({
    professorId: professorId || "",
    courseName: "",
    semester: SEMESTERS[0],
    overallRating: 0,
    criteria: {
      teaching: 0,
      examDifficulty: 0,
      homeWork: 0,
      accessibility: 0,
      examControlLevel: 0,
    },
    comment: "",
    tags: [],
    wouldRecommend: true,
  });

  useEffect(() => {
    if (professorId) {
      fetch(`/api/professors/${professorId}`)
        .then((res) => res.json())
        .then((data) => {
          if (!data.message && !data.error) {
            setProfessor(data);
            setForm((prev) => ({
              ...prev,
              professorId: data.id,
              courseName:
                data.courses && data.courses.length > 0 ? data.courses[0] : "",
            }));
          }
        });
    } else {
      fetch("/api/professors")
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setAllProfessors(data);
        });
    }
  }, [professorId]);

  useEffect(() => {
    fetch("/api/tags")
      .then((res) => res.json())
      .then((data: { Name: string }[]) => {
        const tagNames = data.map((t) => t.Name);
        setTags(tagNames);
      })
      .catch((err) => {
        console.log("Tag fetch error: ", err);
      });
  }, []);

  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleOverallRating = (rating: number) => {
    setForm((prev) => ({ ...prev, overallRating: rating }));
  };

  const handleCriteriaRating = (
    key: keyof typeof form.criteria,
    rating: number,
  ) => {
    setForm((prev) => ({
      ...prev,
      criteria: {
        ...prev.criteria,
        [key]: rating,
      },
    }));
  };

  const handleTagToggle = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSubmit = async () => {
    if (!user) {
      setError(`${errorSuccess("logSubmit")}`);
      return;
    }

    if (!form.professorId) {
      setError(`${errorSuccess("selectProf")}`);
      return;
    }

    if (form.overallRating === 0) {
      setError(`${errorSuccess("giveOverall")}`);
      return;
    }

    if (form.criteria.teaching === 0) {
      setError(`${errorSuccess("teaching")}`);
      return;
    }

    if (form.criteria.examDifficulty === 0) {
      setError(`${errorSuccess("examdiff")}`);
      return;
    }

    if (form.criteria.homeWork === 0) {
      setError(`${errorSuccess("homework")}`);
      return;
    }
    if (form.criteria.accessibility === 0) {
      setError(`${errorSuccess("access")}`);
      return;
    }

    if (form.criteria.examControlLevel === 0) {
      setError(`${errorSuccess("examcontrol")}`);
      return;
    }


    if (form.comment.length < 10) {
      setError(`${errorSuccess("lengthComment")}`);
      return;
    }



    setError("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, userId: user?.userId }),
      });
      const data: { message?: unknown; code?: unknown } = await res.json();

      if (res.ok) {
        setSubmitted(true);
      } else {
        setError(
          data.code === "REVIEW_ALREADY_EXISTS"
            ? errorSuccess("reviewAlreadyExists")
            : typeof data.message === "string"
              ? data.message
              : errorSuccess("serverOccured"),
        );
      }
    } catch (err) {
      setError(`${errorSuccess("couldnotReach")}`);
    }
  };

  const fc = professor
    ? FACULTY_COLORS[professor.faculty] || DEFAULT_FACULTY_COLOR
    : DEFAULT_FACULTY_COLOR;

  {
    /* Success state */
  }
  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 gap-4 px-6">
        <div className="w-16 h-16 rounded-full bg-primary-dim flex items-center justify-center">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0060a9"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <h2
          className="text-xl font-bold text-text text-center"
          style={{ fontFamily: "Syne, sans-serif" }}
        >
          {rateProf("reviewSub")}
        </h2>
        <p className="text-sm text-text2 text-center max-w-sm">
          {rateProf("reviewMessage")}
        </p>
        <div className="flex gap-3 mt-2">
          <button
            onClick={() =>
              router.push(
                `/${params.locale as string}/professor/${form.professorId}`,
              )
            }
            className="px-5 py-2.5 bg-primary rounded-xl text-sm font-semibold text-white cursor-pointer hover:bg-[#004d8a] transition-colors shadow-[0_2px_12px_rgba(0,96,169,0.25)]"
          >
            {rateProf("dashboard")}
          </button>
        </div>
      </div>
    );
  }

  const criteriaEntries = Object.entries(CRITERIS_LABELS) as [
    keyof typeof CRITERIS_LABELS,
    string,
  ][];

  const ratingBreakDown = professor?.ratingBreakDown || [];

  return (
    <div className="flex flex-col">
      {/* Desktop top bar */}
      <div className="hidden lg:flex items-center px-6 py-3 border-b border-border bg-bg2 sticky z-10">
        <button
          onClick={() => router.back()}
          className="text-sm text-text2 hover:text-text transition-colors cursor-pointer"
        >
          ← {buttons("back")}
        </button>
      </div>

      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_300px] min-h-screen">
        {/* Form */}
        <div className="p-5 lg:p-6 lg:border-r border-border flex flex-col gap-6">
          {/* Professor selector */}
          <div>
            <p className="text-[10px] text-text3 uppercase tracking-widest mb-3">
              {tTitles("Professor")}
            </p>
            {professor ? (
              <div className="flex items-center gap-3 bg-bg2 border border-border rounded-xl p-3">
                <div className="w-11 h-11 rounded-full bg-amber-dim flex items-center justify-center text-sm text-amber font-semibold shrink-0">
                  {getInitials(professor.firstName, professor.lastName)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-text">
                    {tTitles(professor.title)} {professor.firstName} {professor.lastName}
                  </p>
                  <p className="text-xs text-text3 mt-0.5">
                    {faculties(professor.faculty)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setProfessor(null);
                    router.push(`/${params.locale as string}/rate`);
                  }}
                  className="text-xs text-text3 hover:text-text2 cursor-pointer"
                >
                  {buttons("change")}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-text3 mb-1">{tDash("selectProf")}</p>
                <div className="flex flex-col gap-2 h-auto overflow-y-auto">
                  {allProfessors.slice(0, visibleCount).map((p) => {
                    const pColor =
                      FACULTY_COLORS[p.faculty] || DEFAULT_FACULTY_COLOR;
                    return (
                      <div
                        key={p.id}
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            professorId: p.id,
                            courseName:
                              p.courses && p.courses.length > 0
                                ? p.courses[0]
                                : "",
                          }));
                          router.push(
                            `/${params.locale as string}/rate?professorId=${p.id}`,
                          );
                        }}
                        className="flex items-center gap-3 border border-border rounded-xl p-3 cursor-pointer transition-colors"
                        style={{
                          background: pColor.light,
                          borderColor: pColor.mid,
                        }}
                      >
                        <div
                          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
                          style={{
                            background: pColor.mid,
                            color: pColor.primary,
                          }}
                        >
                          {getInitials(p.firstName, p.lastName)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-text">
                            {tTitles(p.title)} {p.firstName} {p.lastName}
                          </p>
                          <p className="text-xs text-text3">{p.department}</p>
                        </div>
                        <span
                          className={`ml-auto text-sm font-semibold ${getRatingColor(p.overallRating)}`}
                        >
                          {formatRating(p.overallRating)}
                        </span>
                      </div>
                    );
                  })}
                  {visibleCount < allProfessors.length && (
                    <div className="flex justify-center py-6">
                      <button
                        className="px-5 py-2 rounded-full text-xs cursor-pointer border border-primary-mid text-primary hover:opacity-80 transition"
                        onClick={() => setVisibleCount((count) => count + LOAD_MORE)}
                      >
                        {tDash("showMore")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {professor && (
            <>
              {/* Course */}
              <div>
                <p className="text-[10px] text-text2 uppercase trancking-widest mb-3">
                  {rateProf("course")}
                </p>
                <select
                  value={form.courseName}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, courseName: e.target.value }))
                  }
                  className="w-full bg-bg2 border border-border rounded-xl px-4 py-3 text-sm text-text outline-none focus:border-primary transition-colors cursor-pointer appearance-none"
                >
                  {(professor.courses || []).map((course: string) => (
                    <option key={course} value={course}>
                      {course}
                    </option>
                  ))}
                </select>
              </div>

              {/* Semester */}
              <div>
                <p className="text-[10px] text-text2 uppercase tracking-widest mb-3">
                  {rateProf("semester")}
                </p>
                <select
                  value={form.semester}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, semester: e.target.value }))
                  }
                  className="w-full bg-bg2 border border-border rounded-xl px-4 py-3 text-sm text-text outline-none focus:border-primary transition-colors cursor-pointer appearance-none"
                >
                  {SEMESTERS.map((semester) => {
                    const displaySemester = semester.endsWith("Fall")
                      ? semester.replace("Fall", `${label("ratingFall")}`) :
                      semester.replace("Spring", `${label("ratingSpring")}`)
                    return (
                      <option key={semester} value={semester}>
                        {displaySemester}
                      </option>
                    )
                  })}
                </select>
              </div>

              {/* Overall rating */}
              <div>
                <p className="text-[10px] text-text2 uppercase tracking-widest mb-3">
                  {profId("overallRating")}
                </p>
                <div className="flex gap-2 justify-center py-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleOverallRating(star)}
                      className="cursor-pointer transition-transform hover:scale-110 active:scale-95"
                    >
                      <svg width="38" height="38" viewBox="0 0 24 24">
                        <polygon
                          points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                          fill={
                            star <= form.overallRating
                              ? form.overallRating > 3
                                ? "#0060a9"
                                : form.overallRating === 1
                                  ? "#dc2626"
                                  : "#d4a017"
                              : "#d8dfe6"
                          }
                        />
                      </svg>
                    </button>
                  ))}
                </div>
              </div>

              {/* Criteria */}
              <div>
                <p className="text-[10px] text-text3 uppercase tracking-widest mb-3">
                  {rateProf("detCriteria")}
                </p>
                <div className="flex flex-col gap-3">
                  {criteriaEntries.map(([key, label]) => (
                    <div key={key} className="flex items-center gap-3">
                      <span className="text-xs text-text2 w-45 shrink-0">
                        {profId(key)}
                      </span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => handleCriteriaRating(key, star)}
                            className="cursor-pointer transition-transform hover:scale-110"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24">
                              <polygon
                                points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                                fill={
                                  star <= form.criteria[key]
                                    ? form.criteria[key] > 3
                                      ? "#0060a9"
                                      : form.criteria[key] === 1
                                        ? "#dc2626"
                                        : "#d4a017"
                                    : "#d8dfe6"
                                }
                              />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div>
                <p className="text-[10px] text-text2 uppercase tracking-widest mb-3">
                  {rateProf("comment")}
                </p>
                <div className="bg-bg2 border-border2 rounded-xl p-3 focus-within:border-primary transition-colors">
                  <textarea
                    value={form.comment}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, comment: e.target.value }))
                    }
                    placeholder={rateProf("commentPlaceHolder")}
                    maxLength={500}
                    rows={4}
                    className="w-full bg-transparent text-sm text-text placeholder:text-text3 outline-none resize-none"
                  />
                  <p className="text-[10px] text-text3 text-right mt-1">
                    {form.comment.length}/500;
                  </p>
                </div>
              </div>

              {/* Tags */}
              <div>
                <p className="text-[10px] text-text3 uppercase tracking-widest mb-3">
                  {rateProf("addTag")}
                </p>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1.5 rounded-full text-xs cursor-pointer transition-all border ${!form.tags.includes(tag)
                        ? "bg-bg2 border-border text-text2 hover:border-border"
                        : ""
                        }`}
                      style={
                        form.tags.includes(tag)
                          ? {
                            backgroundColor: fc.light,
                            borderColor: fc.primary,
                            color: fc.primary,
                          }
                          : {}
                      }
                    >
                      {profTags(tag)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Would Recommend */}
              <div>
                <p className="text-[10px] text-text2 uppercase tracking-widest mb-3">
                  {rateProf("wouldProf")}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setForm((prev) => ({ ...prev, wouldRecommend: true }))
                    }
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all border ${form.wouldRecommend
                      ? "bg-primary-dim border-border text-primary"
                      : "border-border text-text2 hover:bg-bg2"
                      }`}
                  >
                    {buttons("yesRecommend")}
                  </button>

                  <button
                    onClick={() =>
                      setForm((prev) => ({ ...prev, wouldRecommend: false }))
                    }
                    className={`flex-1 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-all border ${!form.wouldRecommend
                      ? "bg-amber-dim border-amber text-amber"
                      : "border-border text-text2 hover:bg-bg2"
                      }`}
                  >
                    {buttons("noRecommend")}
                  </button>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-50 text-red-500 text-sm rounded-xl border border-red-100 text-center">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                onClick={handleSubmit}
                className="w-full py-3.5 rounded-xl text-sm font-semibold text-white hover:bg-[#004d8a] transition-colors cursor-pointer"
                style={{
                  background: `${fc.primary}`,
                  boxShadow: `${fc.shadow}`,
                }}
              >
                {buttons("submitReview")}
              </button>
            </>
          )}
        </div>

        {/* Sidebar - Desktop */}
        <div className="hidden lg:flex flex-col gap-5 p-6">
          {/* Privacy */}
          <p className="text-[10px] text-text2 uppercase tracking-widest mb-3">
            {rules("privacyTitle")}
          </p>
          <div className="bg-bg2 rounded-xl p-4">
            <p className="text-xs text-text2 mb-3 leading-relaxed">
              <span className="inline-block w-2 h-2 rounded-full bg-primary mr-1.5"></span>
              {rules("privacyDesc")}
            </p>
            <div className="flex flex-col">
              {[
                rules("rule1"),
                rules("rule3"),
                rules("rule4"),
              ].map((rule) => (
                <div key={rule} className="flex items-start gap-2">
                  <div className="w-1 h-1 rounded-full bg-text3 shrink-0 mt-1.5" />
                  <p className="text-[11px] text-text3 leading-relaxed">
                    {rule}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Current Rating */}
        {professor && (
          <div>
            <p className="text-[10px] text-text2 uppercase tracking-widest mb-3 ml-5">
              {rateProf("currentRating")}
            </p>
            <div className="bg-bg2 rounded-xl p-4">
              <p
                className={`text-4xl font-bold text-center mb-1`}
                style={{
                  color: `${fc.primary}`,
                }}
              >
                {formatRating(professor.overallRating)}
              </p>
              <p className="text-[11px] text-text3 text-center mb-4">
                {professor.reviewCount} {rateProf("studentRating")}
              </p>
              <div className="flex flex-col gap-2">
                {ratingBreakDown.map(
                  ({ star, percent }: { star: number; percent: number }) => (
                    <div
                      key={star}
                      className="flex items-center gap-2 text-[10px]"
                    >
                      <span className="text-text3 w-6 flex items-center justify-center gap-1">
                        {star}

                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="24"
                          height="24"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="lucide lucide-star w-2.75 h-2.75 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        >
                          <path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"></path>
                        </svg>
                      </span>
                      <div className="flex-1 h-0.75 bg-bg4 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${percent}`,
                            background:
                              star >= 4
                                ? "#0060a9"
                                : star >= 2
                                  ? "#d4a017"
                                  : "#dc2626",
                          }}
                        />
                      </div>
                      <span className="text text-2 w-7 text-right">
                        {percent}%
                      </span>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function RatePage() {
  const rateProf = useTranslations("rateProf");
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh] text-text3">
          {rateProf("loading")}
        </div>
      }
    >
      <RatePageContent />
    </Suspense>
  );
}
