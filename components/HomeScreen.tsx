
import React, { useRef } from 'react';
import { Book } from '../types';

interface HomeScreenProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onAddBook: () => void;
  onEditBook: (book: Book, e: React.MouseEvent) => void;
  onDeleteBook: (id: string, e: React.MouseEvent) => void;
  onImportBook: (file: File) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ books, onSelectBook, onAddBook, onEditBook, onDeleteBook, onImportBook }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="w-full max-w-4xl animate-in fade-in zoom-in-95 duration-500">
      {/* Header with Title and Import Button */}
      <div className="flex flex-row justify-between items-center mb-10">
        <div className="flex flex-col">
          <h2 className="text-4xl font-fredoka text-slate-700">My Library 📚</h2>
          <p className="text-slate-500 font-medium mt-1">Add a new book module to start learning!</p>
        </div>

        {/* Import Button in Top Right */}
        <button 
          onClick={() => fileInputRef.current?.click()}
          className="bg-sky-100 text-sky-600 px-5 py-2.5 rounded-2xl font-bold hover:bg-sky-200 transition-all flex items-center gap-2 shadow-sm border-2 border-transparent hover:border-sky-300"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={(e) => e.target.files?.[0] && onImportBook(e.target.files[0])} 
            accept=".json" 
            className="hidden" 
          />
          <span className="text-xl">📥</span>
          <span>Import</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
        {/* Existing Books */}
        {books.map((book) => (
          <div key={book.id} onClick={() => onSelectBook(book)} className="group relative cursor-pointer">
            <div className="aspect-[3/4] bg-white rounded-r-2xl rounded-l-md shadow-2xl border-l-8 border-slate-200 group-hover:-rotate-2 transition-transform duration-300 relative overflow-hidden flex flex-col">
              <div className="h-1/3 bg-sky-400 flex items-center justify-center text-5xl relative">
                📖
              </div>
              <div className="p-6 flex-grow flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-fredoka text-slate-700 leading-tight">{book.title}</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider mt-1 block text-slate-400">
                    Custom Collection
                  </span>
                </div>
                <div className="flex justify-end items-center">
                  {!book.isPreloaded && (
                    <div className="flex gap-4">
                      <button onClick={(e) => onEditBook(book, e)} className="text-slate-300 hover:text-sky-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button onClick={(e) => onDeleteBook(book.id, e)} className="text-slate-300 hover:text-red-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/20"></div>
            </div>
            <div className="absolute -bottom-2 -right-2 w-full h-full -z-10 rounded-r-2xl bg-slate-200"></div>
          </div>
        ))}

        {/* Add New Book Card */}
        <div onClick={onAddBook} className="group relative cursor-pointer">
          <div className="aspect-[3/4] bg-white/80 rounded-r-2xl rounded-l-md border-4 border-dashed border-sky-200 flex flex-col items-center justify-center gap-4 transition-all hover:bg-sky-50 hover:border-sky-400">
            <div className="w-16 h-16 rounded-full bg-sky-100 flex items-center justify-center text-3xl shadow-sm text-sky-500 group-hover:scale-110 transition-all">
              +
            </div>
            <span className="font-fredoka text-sky-500">Create New Book</span>
          </div>
        </div>
      </div>
    </div>
  );
};
