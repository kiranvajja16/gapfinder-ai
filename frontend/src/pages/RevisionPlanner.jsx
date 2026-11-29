
import { useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";
import { CalendarDays, Clock } from "lucide-react";

function RevisionPlanner() {
  const [minutes, setMinutes] = useState(120);
  const [plan, setPlan] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generatePlan = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setPlan(null);

    try {
      const [planResponse, summaryResponse] = await Promise.all([
        api.post("/revision-plan/generate", {
          study_time_minutes: Number(minutes),
        }),
        api.get("/revision-plan/summary"),
      ]);

      setPlan(planResponse.data);
      setSummary(summaryResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to generate revision plan.");
    } finally {
      setLoading(false);
    }
  };

  const tasks = plan?.plan || plan?.tasks || plan?.revision_plan || [];

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">Adaptive Revision Planner</h1>
          <p className="mt-1 text-slate-500">
            Create a revision schedule based on your knowledge gaps.
          </p>

          <form onSubmit={generatePlan} className="mt-6 rounded-xl border bg-white p-6">
            <label className="mb-2 block font-medium">
              How much time can you study today?
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min="15"
                max="1440"
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
                className="w-40 rounded-lg border p-3"
                required
              />
              <span className="text-slate-500">Minutes</span>

              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-indigo-600 px-5 py-3 text-white disabled:opacity-60"
              >
                Generate My Plan
              </button>
            </div>
          </form>

          {error && <p className="mt-4 text-red-600">{error}</p>}
          {loading && <Loading message="Creating your personalized study plan..." />}

          {summary && (
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Object.entries(summary).map(([key, value]) => (
                <div key={key} className="rounded-xl border bg-white p-4">
                  <p className="text-sm capitalize text-slate-500">
                    {key.replaceAll("_", " ")}
                  </p>
                  <p className="mt-2 text-2xl font-bold">{value}</p>
                </div>
              ))}
            </div>
          )}

          {plan && (
            <section className="mt-8">
              <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold">
                <CalendarDays className="text-indigo-600" />
                Your Revision Schedule
              </h2>

              {tasks.length === 0 ? (
                <div className="rounded-xl border bg-white p-5">
                  <p className="text-slate-600">
                    Your plan was generated, but no task list was found in the response.
                    Review the backend response during final testing.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {tasks.map((task, index) => (
                    <div key={task.topic_id || index} className="rounded-xl border bg-white p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold">
                          {task.topic_name || task.topic || task.name}
                        </h3>
                        <span className="flex items-center gap-1 text-sm font-medium text-indigo-600">
                          <Clock size={16} />
                          {task.allocated_minutes ?? task.minutes ?? 0} min
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-600">
                        {task.recommendation || task.action || task.status || "Revise this topic."}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default RevisionPlanner;
