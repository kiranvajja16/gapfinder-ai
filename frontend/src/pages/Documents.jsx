
import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";
import { Upload, FileText, Trash2 } from "lucide-react";

function Documents() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await api.get("/documents");
      setDocuments(response.data.documents || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a PDF file.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const response = await api.post("/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setMessage(response.data.message || "Document uploaded successfully.");
      setFile(null);
      e.target.reset();
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.detail || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold text-slate-800">
            Study Documents
          </h1>

          <p className="mt-1 text-slate-500">
            Upload your syllabus, textbooks and study materials.
          </p>

          <form
            onSubmit={handleUpload}
            className="mt-6 rounded-xl border bg-white p-6"
          >
            <div className="flex items-center gap-3">
              <Upload className="text-indigo-600" size={25} />
              <h2 className="text-lg font-semibold">Upload PDF</h2>
            </div>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files[0] || null)}
              className="mt-5 block w-full rounded-lg border p-3"
            />

            <button
              type="submit"
              disabled={uploading}
              className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {uploading ? "Uploading..." : "Upload Document"}
            </button>

            {message && (
              <p className="mt-3 text-sm text-green-600">{message}</p>
            )}

            {error && (
              <p className="mt-3 text-sm text-red-600">{error}</p>
            )}
          </form>

          <section className="mt-8 rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">Uploaded Documents</h2>

            {loading ? (
              <Loading message="Loading documents..." />
            ) : documents.length === 0 ? (
              <p className="mt-5 text-slate-500">
                No documents uploaded yet.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {documents.map((doc, index) => (
                  <div
                    key={`${doc.filename}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-lg border p-4"
                  >
                    <div className="flex items-center gap-3">
                      <FileText className="text-indigo-600" />
                      <div>
                        <p className="font-medium text-slate-800">
                          {doc.filename}
                        </p>
                        <p className="text-sm text-slate-500">
                          {doc.total_pages} pages · {doc.total_chunks} chunks
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}

export default Documents;
