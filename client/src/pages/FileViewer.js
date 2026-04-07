import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { renderAsync } from "docx-preview";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import { formatProjectDate } from "../utils/projectDates";

function FileViewer() {
  const navigate = useNavigate();
  const { filename } = useParams();
  const [searchParams] = useSearchParams();
  const decodedName = decodeURIComponent(filename || "");
  const encodedName = encodeURIComponent(decodedName);
  const ext = decodedName.split(".").pop()?.toLowerCase();
  const fileUrl = `http://localhost:4000/uploads/${encodedName}`;
  const canPreviewPdf = ext === "pdf";
  const canPreviewDocx = ext === "docx";
  const dueDate = searchParams.get("dueDate");
  const docxRef = useRef(null);
  const [docxError, setDocxError] = useState("");
  const [isLoadingDocx, setIsLoadingDocx] = useState(false);

  useEffect(() => {
    if (!canPreviewDocx) return;
    let isMounted = true;
    setIsLoadingDocx(true);
    setDocxError("");

    fetch(fileUrl)
      .then((res) => res.arrayBuffer())
      .then((buffer) => {
        if (!isMounted) return;
        if (docxRef.current) {
          docxRef.current.innerHTML = "";
          renderAsync(buffer, docxRef.current);
        }
      })
      .catch((err) => {
        console.error("DOCX preview failed:", err);
        if (isMounted) setDocxError("Unable to preview this DOCX file.");
      })
      .finally(() => {
        if (isMounted) setIsLoadingDocx(false);
      });

    return () => {
      isMounted = false;
    };
  }, [canPreviewDocx, fileUrl]);

  return (
    <>
      <Navbar />
      <motion.section 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3 }}
        className="container mx-auto px-4 py-8 md:py-12 flex flex-col items-center justify-center min-h-[calc(100vh-64px)]"
      >
        <div className="glass-panel w-full max-w-5xl h-[80vh] rounded-3xl p-6 md:p-8 relative flex flex-col border border-slate-700/50 bg-slate-900/60 shadow-2xl backdrop-blur-xl">
          <div className="mb-6 flex flex-col sm:flex-row gap-4 items-center justify-between border-b border-slate-700/50 pb-4 shrink-0">
            <div className="text-center sm:text-left w-full sm:w-auto">
              <p className="text-blue-400 font-semibold tracking-widest text-xs uppercase mb-1">Document Viewer</p>
              <h2 className="text-xl md:text-2xl font-bold text-white truncate max-w-xl" title={decodedName}>{decodedName}</h2>
              {dueDate && (
                <p className="text-sm text-slate-400 mt-2">
                  Project Due Date: <span className="text-amber-300">{formatProjectDate(dueDate)}</span>
                </p>
              )}
            </div>
            <div className="flex gap-3">
              <a 
                className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 hover:text-blue-300 border border-blue-500/30 py-2 px-4 rounded-xl text-sm font-medium transition-colors flex items-center gap-2" 
                href={fileUrl} 
                download
              >
                <ion-icon name="download-outline"></ion-icon> Download
              </a>
              <button 
                className="bg-slate-700 hover:bg-slate-600 text-white py-2 px-4 rounded-xl text-sm font-medium transition-colors flex items-center gap-2" 
                onClick={() => navigate(-1)}
              >
                <ion-icon name="close-outline"></ion-icon> Close
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-hidden bg-white rounded-2xl border border-slate-600 shadow-inner relative">
            {canPreviewPdf ? (
              <iframe
                title="PDF Preview"
                src={fileUrl}
                className="w-full h-full border-0"
              />
            ) : canPreviewDocx ? (
              <div className="w-full h-full overflow-auto p-8 relative">
                {isLoadingDocx && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 z-10">
                    <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-slate-600 font-medium">Loading document...</p>
                  </div>
                )}
                {docxError && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-50/90 z-10">
                    <div className="text-center p-6 max-w-md bg-white rounded-2xl shadow-xl border border-red-100">
                      <ion-icon name="alert-circle" class="text-5xl text-red-500 mb-2"></ion-icon>
                      <p className="text-red-600 font-semibold">{docxError}</p>
                    </div>
                  </div>
                )}
                <div ref={docxRef} className="doc-preview-container max-w-4xl mx-auto" />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-50 text-slate-500 p-8 text-center">
                <ion-icon name="document-text-outline" class="text-7xl mb-4 text-slate-300"></ion-icon>
                <h3 className="text-xl font-bold text-slate-700 mb-2">Preview Not Available</h3>
                <p className="max-w-md">
                  This file type cannot be previewed in the browser. Please use the download button to view it locally.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.section>
    </>
  );
}

export default FileViewer;
