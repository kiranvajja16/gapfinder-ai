
import { useEffect, useState } from "react";
import api from "../services/api";
import {
  User,
  Mail,
  ShieldCheck,
  BookOpen,
  ClipboardList,
  Target,
  RefreshCw,
} from "lucide-react";

function Profile() {
  const [user, setUser] = useState(null);
  const [statistics, setStatistics] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError("");

      // Dashboard endpoint already returns student details and statistics.
      const response = await api.get("/dashboard");

      const data = response.data || {};

      setUser(data.student || null);
      setStatistics(data.statistics || {});
    } catch (err) {
      console.error("Profile loading error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to load your profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-4 text-slate-500">Loading your profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-5">
        <p className="text-red-700">{error}</p>
        <button
          onClick={fetchProfile}
          className="mt-3 flex items-center gap-2 font-semibold text-red-700"
        >
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-6 text-slate-600">
        Profile information is not available.
      </div>
    );
  }

  const cards = [
    {
      label: "Total Topics",
      value: statistics.total_topics ?? 0,
      icon: BookOpen,
    },
    {
      label: "Total Quizzes",
      value: statistics.total_quizzes ?? 0,
      icon: ClipboardList,
    },
    {
      label: "Questions Attempted",
      value: statistics.attempted_questions ?? 0,
      icon: Target,
    },
    {
      label: "Overall Accuracy",
      value: `${statistics.overall_accuracy ?? 0}%`,
      icon: ShieldCheck,
    },
  ];

  const initials = String(user.name || "Student")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen space-y-6 bg-slate-50 p-4 md:p-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 md:text-3xl">
          My Profile
        </h1>
        <p className="mt-2 text-slate-500">
          View your GapFinder AI account and learning statistics.
        </p>
      </div>

      {/* Profile card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-32 bg-gradient-to-r from-indigo-600 to-blue-500" />

        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-indigo-100 text-3xl font-bold text-indigo-700 shadow">
              {initials}
            </div>

            <div className="pb-1">
              <h2 className="text-2xl font-bold text-slate-800">
                {user.name || "Student"}
              </h2>
              <p className="text-sm text-slate-500">
                GapFinder AI Student
              </p>
            </div>

            <div className="sm:ml-auto sm:pb-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                <ShieldCheck size={16} />
                Authenticated
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-5 border-t border-slate-100 pt-6 md:grid-cols-2">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-3">
                <User className="text-indigo-600" size={22} />
              </div>

              <div>
                <p className="text-xs text-slate-400">Full Name</p>
                <p className="font-medium text-slate-800">
                  {user.name || "Not available"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-indigo-50 p-3">
                <Mail className="text-indigo-600" size={22} />
              </div>

              <div>
                <p className="text-xs text-slate-400">Email Address</p>
                <p className="break-all font-medium text-slate-800">
                  {user.email || "Not available"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Learning statistics */}
      <div>
        <h2 className="mb-4 text-xl font-semibold text-slate-800">
          Learning Statistics
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{card.label}</p>
                  <div className="rounded-lg bg-indigo-50 p-2">
                    <Icon size={20} className="text-indigo-600" />
                  </div>
                </div>

                <h3 className="mt-4 text-3xl font-bold text-slate-800">
                  {card.value}
                </h3>
              </div>
            );
          })}
        </div>
      </div>

      {/* Account information */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Account Information</h2>

        <div className="mt-4 flex items-center gap-3">
          <ShieldCheck className="text-green-600" size={20} />
          <div>
            <p className="text-sm font-medium text-slate-800">
              Account is active
            </p>
            <p className="text-xs text-slate-500">
              You are successfully authenticated with GapFinder AI.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
