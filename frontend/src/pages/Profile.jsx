
import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";
import { User, Mail, ShieldCheck } from "lucide-react";

function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/me")
      .then((response) => setUser(response.data))
      .catch((err) => {
        setError(err.response?.data?.detail || "Unable to load profile.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">My Profile</h1>
          <p className="mt-1 text-slate-500">
            View your GapFinder AI account information.
          </p>

          {error && <p className="mt-4 text-red-600">{error}</p>}

          {loading ? (
            <Loading message="Loading profile..." />
          ) : user ? (
            <div className="mt-6 max-w-2xl rounded-xl border bg-white p-6">
              <div className="flex items-center gap-4 border-b pb-5">
                <div className="rounded-full bg-indigo-100 p-4">
                  <User size={32} className="text-indigo-600" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">
                    {user.name || "Student"}
                  </h2>
                  <p className="text-sm text-slate-500">GapFinder AI Student</p>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-center gap-3">
                  <Mail className="text-indigo-600" />
                  <div>
                    <p className="text-xs text-slate-500">Email Address</p>
                    <p className="font-medium">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <ShieldCheck className="text-green-600" />
                  <div>
                    <p className="text-xs text-slate-500">Account Status</p>
                    <p className="font-medium text-green-600">Authenticated</p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export default Profile;
