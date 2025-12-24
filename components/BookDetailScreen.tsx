
import React from 'react';
import { Book, Lesson } from '../types';

interface BookDetailScreenProps {
  book: Book;
  lessons: Lesson[];
  onSelectLesson: (lesson: Lesson) => void;
  onEditLesson: (lesson: Lesson) => void;
  onEditBook: () => void;
  onDeleteLesson: (id: string, e: React.MouseEvent) => void;
  onBack: () => void;
  onAddArticle: () => void;
}

export const BookDetailScreen: React.FC<BookDetailScreenProps> = ({ book, lessons, onSelectLesson, onEditLesson, onEditBook, onDeleteLesson, onBack, onAddArticle }) => {
  
  const handleExportBook = () => {
    const dataStr = JSON.stringify({ book, lessons });
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `${book.title.replace(/\s+/g, '_')}_export.json`;
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const isCompletedToday = (lastDate?: string) => {
    if (!lastDate) return false;
    const today = new Date().toLocaleDateString();
    const last = new Date(lastDate).toLocaleDateString();
    return today === last;
  };

  return (
    <div className="w-full max-w-4xl animate-in fade-in duration-500">
      <div className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="text-slate-400 hover:text-sky-500 font-bold flex items-center gap-2 group transition-colors">
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Library
        </button>
        <div className="flex gap-3">
          {!book.isPreloaded && (
            <button onClick={handleExportBook} className="bg-sky-100 text-sky-600 px-5 py-2.5 rounded-2xl font-bold hover:bg-sky-200 transition-all flex items-center gap-2 shadow-sm">
              <span>📤</span> Export
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-[3.5rem] p-10 shadow-2xl border-b-[12px] border-slate-100">
        <div className="flex items-center justify-between mb-12 pb-10 border-b-2 border-slate-50">
          <div className="flex items-center gap-8">
            <div className="w-24 h-24 rounded-[2.5rem] flex items-center justify-center text-5xl shadow-inner bg-sky-100">
               📖
            </div>
            <div>
              <div className="flex items-center gap-4">
                <h2 className="text-4xl font-fredoka text-slate-700 leading-none">{book.title}</h2>
                {!book.isPreloaded && (
                  <button onClick={onEditBook} className="text-slate-300 hover:text-sky-500 transition-colors p-1">
                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                  </button>
                )}
              </div>
              <p className="text-slate-400 font-bold mt-2 uppercase tracking-widest text-sm">{lessons.length} articles in this module</p>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {lessons.map((lesson) => (
            <div 
              key={lesson.id} 
              onClick={() => onSelectLesson(lesson)} 
              className={`group flex items-center justify-between p-6 rounded-[2.5rem] transition-all cursor-pointer relative overflow-hidden border-2
                ${isCompletedToday(lesson.lastCompletedAt) ? 'bg-emerald-50/50 border-emerald-100 hover:bg-emerald-100' : 'bg-white border-transparent hover:bg-sky-50 hover:border-sky-100'}
              `}
            >
              <div className="flex items-center gap-6">
                <div className="relative">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all
                    ${isCompletedToday(lesson.lastCompletedAt) ? 'bg-white text-emerald-500' : 'bg-slate-100 text-slate-400 group-hover:bg-white group-hover:text-sky-500'}
                  `}>
                    {lesson.audioUrl ? '🎧' : '📄'}
                  </div>
                  {isCompletedToday(lesson.lastCompletedAt) && (
                    <div className="absolute -top-3 -right-3 bg-yellow-400 rounded-full w-9 h-9 flex items-center justify-center shadow-lg text-lg border-4 border-white animate-bounce">
                      ✅
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h4 className={`font-fredoka text-xl leading-tight transition-colors ${isCompletedToday(lesson.lastCompletedAt) ? 'text-emerald-700' : 'text-slate-700 group-hover:text-sky-600'}`}>
                      {lesson.title}
                    </h4>
                    {(lesson.totalCompletions || 0) > 0 && (
                      <span className="bg-white/80 border border-emerald-200 text-emerald-600 text-[10px] px-2.5 py-1 rounded-full font-fredoka uppercase shadow-sm">
                        Read {lesson.totalCompletions}x
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] mt-1 block">
                    {lesson.unit || 'Practice'} • {lesson.sentences.length} sentences
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!lesson.isPreloaded && (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); onEditLesson(lesson); }} className="p-2 text-slate-300 hover:text-sky-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button onClick={(e) => onDeleteLesson(lesson.id, e)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                      </button>
                    </>
                  )}
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-slate-100 flex items-center justify-center text-slate-300 group-hover:border-sky-300 group-hover:text-sky-500 transition-all">
                  →
                </div>
              </div>
            </div>
          ))}
          <div onClick={onAddArticle} className="group flex items-center justify-center p-10 rounded-[3rem] border-4 border-dashed border-slate-100 hover:border-emerald-300 hover:bg-emerald-50 transition-all cursor-pointer">
              <span className="font-fredoka text-2xl text-slate-300 group-hover:text-emerald-500">+ Add New Article</span>
          </div>
        </div>
      </div>
    </div>
  );
};
