
import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import Loading from "../components/Loading";
import {
  BookOpen,
  FileText,
  ClipboardList,
  Target,
  Brain,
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
        setError(err.response?.data?.detail || "Unable to load dashboard.");
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold text-slate-800">
            Dashboard
          </h1>

          <p className="mt-1 text-slate-500">
            Your learning progress at a glance.
          </p>

          {error && <p className="mt-4 text-red-600">{error}</p>}

          {!data && !error ? (
            <Loading message="Loading your dashboard..." />
          ) : data ? (
            <>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                  title="Total Topics"
                  value={data.total_topics}
                  icon={BookOpen}
                />
                <StatCard
                  title="Documents"
                  value={data.total_documents}
                  icon={FileText}
                />
                <StatCard
                  title="Quizzes"
                  value={data.total_quizzes}
                  icon={ClipboardList}
                />
                <StatCard
                  title="Questions Attempted"
                  value={data.total_attempts}
                  icon={Target}
                />
                <StatCard
                  title="Correct Answers"
                  value={data.correct_answers}
                  icon={Brain}
                />
                <StatCard
                  title="Overall Accuracy"
                  value={`${data.overall_accuracy ?? 0}%`}
                  description="Based on submitted answers"
                />
              </div>

              <div className="mt-8 rounded-xl border bg-white p-6">
                <h2 className="text-lg font-semibold text-slate-800">
                  Your Learning Overview
                </h2>
                <p className="mt-2 text-slate-500">
                  You currently have {data.knowledge_gaps ?? 0} topics
                  identified as knowledge gaps.
                </p>
              </div>
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
