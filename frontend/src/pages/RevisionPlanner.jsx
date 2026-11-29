
import React, { useEffect, useState } from "react";
import api from "../services/api";

const RevisionPlanner = () => {
  const [studyTime, setStudyTime] = useState(120);
  const [summary, setSummary] = useState(null);
  const [revisionPlan, setRevisionPlan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load revision summary
  const fetchSummary = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/revision-plan/summary");

      setSummary(response.data || {});
    } catch (err) {
      console.error("Revision summary error:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load revision summary. Please check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  // Generate revision plan
  const generatePlan = async () => {
    try {
      setGenerating(true);
      setError("");
      setMessage("");

      const response = await api.post("/revision-plan/generate", {
        study_time_minutes: Number(studyTime),
      });

      const data = response.data || {};

      setRevisionPlan(
        Array.isArray(data.revision_plan) ? data.revision_plan : []
      );

      setMessage(
        data.message || "Your revision plan was generated successfully."
      );
    } catch (err) {
      console.error("Revision plan generation error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to generate your revision plan. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  // Safely read knowledge summary
  const knowledgeSummary =
    summary?.knowledge_summary &&
    typeof summary.knowledge_summary === "object"
      ? summary.knowledge_summary
      : {};

  const summaryItems = [
    { label: "Weak", value: knowledgeSummary.Weak ?? 0 },
    { label: "Medium", value: knowledgeSummary.Medium ?? 0 },
    { label: "Strong", value: knowledgeSummary.Strong ?? 0 },
    {
      label: "Not Attempted",
      value: knowledgeSummary["Not Attempted"] ?? 0,
    },
  ];

  const totalTopics = Number(summary?.total_topics ?? 0);

  const formatAccuracy = (value) => {
    if (value === null || value === undefined || value === "") {
      return "Not available";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) return "Not available";

    return `${number <= 1 ? (number * 100).toFixed(1) : number.toFixed(1)}%`;
  };

  const formatMinutes = (value) => {
    const minutes = Number(value);

    if (!Number.isFinite(minutes)) return "0 min";

    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const remaining = minutes % 60;
      return remaining ? `${hours}h ${remaining}m` : `${hours}h`;
    }

    return `${minutes} min`;
  };

  const getLevelStyle = (level) => {
    const normalized = String(level || "").toLowerCase();

    if (normalized.includes("weak")) {
      return "bg-red-100 text-red-700";
    }

    if (normalized.includes("medium")) {
      return "bg-yellow-100 text-yellow-700";
    }

    if (normalized.includes("strong")) {
      return "bg-green-100 text-green-700";
    }

    return "bg-gray-100 text-gray-700";
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 rounded bg-gray-200" />
          <div className="h-24 rounded-xl bg-gray-200" />
          <div className="h-40 rounded-xl bg-gray-200" />
        </div>
        <p className="mt-4 text-gray-500">
          Loading your revision planner...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-gray-50 p-4 md:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 md:text-3xl">
          Revision Planner
        </h1>
        <p className="mt-2 text-gray-600">
          Get an adaptive study schedule based on your topic performance.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
          <button
            onClick={fetchSummary}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Success message */}
      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          {message}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryItems.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{item.label} Topics</p>
            <h2 className="mt-2 text-3xl font-bold text-gray-800">
              {Number(item.value) || 0}
            </h2>
          </div>
        ))}
      </div>

      {/* Study time configuration */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-800">
          Create Your Study Schedule
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Choose how much time you want to spend revising.
        </p>

        <div className="mt-5 max-w-md">
          <label
            htmlFor="studyTime"
            className="mb-2 block font-medium text-gray-700"
          >
            Available study time (minutes)
          </label>

          <input
            id="studyTime"
            type="number"
            min="15"
            max="1440"
            step="5"
            value={studyTime}
            onChange={(e) => setStudyTime(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <p className="mt-2 text-sm text-gray-500">
            Your selected time: {formatMinutes(studyTime)}
          </p>
        </div>

        <button
          onClick={generatePlan}
          disabled={
            generating ||
            Number(studyTime) < 15 ||
            Number(studyTime) > 1440
          }
          className="mt-5 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generating ? "Generating Plan..." : "Generate Revision Plan"}
        </button>
      </div>

      {/* Topic count */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-gray-500">Total Topics</p>
        <h2 className="mt-1 text-2xl font-bold text-gray-800">
          {totalTopics}
        </h2>
      </div>

      {/* Generated plan */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-xl font-semibold text-gray-800">
            Your Revision Schedule
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Topics are arranged according to their revision priority.
          </p>
        </div>

        {generating ? (
          <p className="py-8 text-center text-gray-500">
            AI is preparing your revision schedule...
          </p>
        ) : revisionPlan.length === 0 ? (
          <div className="rounded-lg bg-gray-50 px-4 py-10 text-center">
            <h3 className="font-semibold text-gray-700">
              No revision plan generated yet
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              Select your available study time and click Generate Revision
              Plan.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {revisionPlan.map((item, index) => (
              <div
                key={item.topic_id ?? index}
                className="rounded-xl border border-gray-200 p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Revision {index + 1}
                    </p>

                    <h3 className="mt-1 text-lg font-semibold text-gray-800">
                      {item.topic || "Untitled Topic"}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {item.subject || "General"}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getLevelStyle(
                      item.knowledge_level
                    )}`}
                  >
                    {item.knowledge_level || "Not Attempted"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-500">Accuracy</p>
                    <p className="mt-1 font-semibold text-gray-800">
                      {formatAccuracy(item.accuracy)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Study Time</p>
                    <p className="mt-1 font-semibold text-gray-800">
                      {formatMinutes(item.allocated_minutes)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Priority Score</p>
                    <p className="mt-1 font-semibold text-gray-800">
                      {item.priority_score ?? "N/A"}
                    </p>
                  </div>
                </div>

                {item.recommendation && (
                  <div className="mt-4 rounded-lg bg-blue-50 p-3">
                    <p className="text-sm font-medium text-blue-800">
                      Recommendation
                    </p>
                    <p className="mt-1 text-sm text-blue-700">
                      {item.recommendation}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RevisionPlanner;
