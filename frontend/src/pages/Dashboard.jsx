
import { useEffect, useState } from "react";
import api from "../services/api";
import StatCard from "../components/StatCard";
import Loading from "../components/Loading";

import {
  BookOpen,
  FileText,
  ClipboardList,
  Target,
  Brain,
  AlertTriangle,
  TrendingUp,
  CheckCircle,
} from "lucide-react";

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await api.get("/dashboard");
        setData(response.data);
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load dashboard."
        );
      }
    };

    fetchDashboard();
  }, []);

  if (!data && !error) {
    return <Loading message="Loading your dashboard..." />;
  }

  if (error) {
    return (
      <div className="rounded-xl border bg-white p-6">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  const gaps = data.knowledge_gaps || {};

  const getCount = (value) => {
    if (Array.isArray(value)) return value.length;
    if (typeof value === "number") return value;
    return 0;
  };

  const weak = getCount(gaps.weak_topics);
  const medium = getCount(gaps.medium_topics);
  const strong = getCount(gaps.strong_topics);
  const unattempted = getCount(gaps.unattempted_topics);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800">
        Dashboard
      </h1>

      <p className="mt-1 text-slate-500">
        Your learning progress at a glance.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Topics"
          value={data.total_topics ?? 0}
          icon={BookOpen}
        />

        <StatCard
          title="Documents"
          value={data.total_documents ?? 0}
          icon={FileText}
        />

        <StatCard
          title="Quizzes"
          value={data.total_quizzes ?? 0}
          icon={ClipboardList}
        />

        <StatCard
          title="Questions Attempted"
          value={data.total_attempts ?? 0}
          icon={Target}
        />

        <StatCard
          title="Correct Answers"
          value={data.correct_answers ?? 0}
          icon={Brain}
        />

        <StatCard
          title="Overall Accuracy"
          value={`${data.overall_accuracy ?? 0}%`}
          description="Based on submitted answers"
          icon={TrendingUp}
        />
      </div>

      <div className="mt-8 rounded-xl border bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-800">
          Your Learning Overview
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Track your understanding of different topics.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg bg-red-50 p-4">
            <AlertTriangle className="mb-2 text-red-600" />
            <p className="text-sm text-slate-600">Weak Topics</p>
            <h3 className="text-2xl font-bold text-red-600">
              {weak}
            </h3>
          </div>

          <div className="rounded-lg bg-yellow-50 p-4">
            <Target className="mb-2 text-yellow-600" />
            <p className="text-sm text-slate-600">Medium Topics</p>
            <h3 className="text-2xl font-bold text-yellow-600">
              {medium}
            </h3>
          </div>

          <div className="rounded-lg bg-green-50 p-4">
            <CheckCircle className="mb-2 text-green-600" />
            <p className="text-sm text-slate-600">Strong Topics</p>
            <h3 className="text-2xl font-bold text-green-600">
              {strong}
            </h3>
          </div>

          <div className="rounded-lg bg-slate-100 p-4">
            <BookOpen className="mb-2 text-slate-600" />
            <p className="text-sm text-slate-600">Not Attempted</p>
            <h3 className="text-2xl font-bold text-slate-700">
              {unattempted}
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
