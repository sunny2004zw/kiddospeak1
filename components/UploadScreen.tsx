
import React, { useState } from 'react';

interface UploadScreenProps {
  onUpload: (title: string, file: File, audioFile?: File) => void;
  error: string | null;
}

export const UploadScreen: React.FC<UploadScreenProps> = ({ onUpload, error }) => {
  const [articleTitle, setArticleTitle] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);

  const handleSubmit = () => {
    if (docFile) {
      onUpload(articleTitle, docFile, audioFile || undefined);
    }
  };

  return (
    <div className="mt-8 w-full max-w-xl bg-white p-10 rounded-[3rem] shadow-2xl border-b-8 border-emerald-200 text-center relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -z-10 opacity-50"></div>
      
      <div className="mb-8">
        <div className="text-6xl mb-4 float-anim inline-block">✨</div>
        <h2 className="text-3xl font-fredoka text-slate-700">Add New Article</h2>
        <p className="text-slate-500 mt-2 font-medium">Upload files to this book module</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-500 p-4 rounded-2xl mb-6 text-sm font-bold border-2 border-red-100">
          ⚠️ {error}
        </div>
      )}

      <div className="space-y-6 text-left">
        {/* Article Title */}
        <div>
          <label className="block text-slate-400 text-xs font-bold uppercase mb-2 ml-4">Article Name</label>
          <input 
            type="text" 
            placeholder="e.g. Unit 2 Part A"
            className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 focus:border-emerald-300 outline-none font-bold text-slate-700 transition-colors"
            value={articleTitle}
            onChange={(e) => setArticleTitle(e.target.value)}
          />
        </div>

        {/* File Inputs */}
        <div className="grid grid-cols-1 gap-4">
          <div className="p-5 bg-sky-50 rounded-[2rem] border-2 border-sky-100">
            <p className="font-fredoka text-sky-600 mb-2">📄 Textbook PDF / Image</p>
            <input type="file" accept=".pdf,image/*,.txt" onChange={(e) => setDocFile(e.target.files?.[0] || null)} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-sky-500 file:text-white" />
          </div>
          
          <div className="p-5 bg-yellow-50 rounded-[2rem] border-2 border-yellow-100">
            <p className="font-fredoka text-yellow-600 mb-2">🎵 Audio File (Optional)</p>
            <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-yellow-500 file:text-white" />
          </div>
        </div>

        <button 
          disabled={!docFile}
          onClick={handleSubmit}
          className={`w-full py-5 rounded-3xl font-fredoka text-2xl transition-all shadow-lg mt-4
            ${docFile ? 'bg-emerald-500 text-white shadow-[0_8px_0_#10b981] hover:translate-y-1 active:shadow-none' : 'bg-slate-200 text-slate-400'}
          `}
        >
          Create ✨
        </button>
      </div>
    </div>
  );
};
