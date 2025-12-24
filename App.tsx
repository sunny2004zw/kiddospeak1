
import React, { useState, useEffect, useRef } from 'react';
import { AppState, Sentence, Lesson, Book } from './types.ts';
import { geminiService, storageService } from './services.ts';

// --- SUB-COMPONENT: Header ---
const Header: React.FC = () => {
  const [streak, setStreak] = useState(0);
  useEffect(() => {
    setStreak(parseInt(localStorage.getItem('streak_count') || '0'));
  }, []);
  return (
    <header className="bg-white shadow-sm border-b-4 border-yellow-300 p-4 sticky top-0 z-50 w-full">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-400 p-2 rounded-2xl rotate-3 shadow-md">
            <span className="text-3xl">⭐</span>
          </div>
          <h1 className="text-3xl font-fredoka text-sky-500 tracking-wider">Kiddo<span className="text-yellow-500">Speak</span></h1>
        </div>
        <div className="flex items-center gap-4">
          {streak > 0 && (
            <div className="flex items-center gap-1 bg-orange-50 px-4 py-2 rounded-full border-2 border-orange-100 animate-bounce">
              <span className="text-xl">🔥</span>
              <span className="font-fredoka text-orange-500">{streak} Day Streak!</span>
            </div>
          )}
          <div className="hidden sm:flex items-center gap-2 text-sky-600 font-bold">
            <span>Let's Learn!</span>
            <div className="w-8 h-8 bg-sky-100 rounded-full flex items-center justify-center animate-bounce">🎈</div>
          </div>
        </div>
      </div>
    </header>
  );
};

// --- SUB-COMPONENT: LoadingScreen ---
const LoadingScreen: React.FC<{ message?: string }> = ({ message = "Magic is happening..." }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
    <div className="relative w-40 h-40 mb-10">
      <div className="absolute inset-0 border-8 border-sky-100 rounded-[2rem] animate-pulse scale-110"></div>
      <div className="absolute inset-0 border-8 border-yellow-400 rounded-[2rem] border-t-transparent animate-spin duration-700"></div>
      <div className="absolute inset-0 flex items-center justify-center text-6xl drop-shadow-lg">🧙‍♂️</div>
    </div>
    <h3 className="text-3xl font-fredoka text-sky-600 animate-pulse tracking-wide">{message}</h3>
    <p className="text-slate-500 mt-4 font-medium bg-white px-6 py-2 rounded-full shadow-sm">AI is preparing your lesson... ✨</p>
  </div>
);

// --- SUB-COMPONENT: HomeScreen ---
const HomeScreen: React.FC<{
  books: Book[];
  onSelectBook: (book: Book) => void;
  onAddBook: () => void;
  onDeleteBook: (id: string, e: React.MouseEvent) => void;
}> = ({ books, onSelectBook, onAddBook, onDeleteBook }) => {
  return (
    <div className="w-full max-w-4xl animate-in fade-in zoom-in-95 duration-500">
      <div className="flex flex-row justify-between items-center mb-10">
        <div>
          <h2 className="text-4xl font-fredoka text-slate-700">My Library 📚</h2>
          <p className="text-slate-500 font-medium mt-1">Select a book to start learning!</p>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
        {books.map((book) => (
          <div key={book.id} onClick={() => onSelectBook(book)} className="group relative cursor-pointer">
            <div className="aspect-[3/4] bg-white rounded-r-2xl rounded-l-md shadow-2xl border-l-8 border-slate-200 group-hover:-rotate-2 transition-all p-6 flex flex-col justify-between">
              <div className="h-1/3 bg-sky-400 -m-6 mb-4 flex items-center justify-center text-5xl rounded-tr-2xl">📖</div>
              <h3 className="text-xl font-fredoka text-slate-700 leading-tight">{book.title}</h3>
              <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => onDeleteBook(book.id, e)} className="text-slate-300 hover:text-red-500">🗑️</button>
              </div>
            </div>
          </div>
        ))}
        <div onClick={onAddBook} className="aspect-[3/4] bg-white/80 rounded-r-2xl border-4 border-dashed border-sky-200 flex flex-col items-center justify-center gap-4 hover:bg-sky-50 cursor-pointer group">
          <div className="w-16 h-16 rounded-full bg-sky-100 flex items-center justify-center text-3xl text-sky-500 group-hover:scale-110 transition-all">+</div>
          <span className="font-fredoka text-sky-500">New Book</span>
        </div>
      </div>
    </div>
  );
};

// --- SUB-COMPONENT: LessonScreen ---
const LessonScreen: React.FC<{ sentences: Sentence[], lessonId: string, title: string, onReset: () => void }> = ({ sentences, lessonId, title, onReset }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'playing' | 'recording' | 'loading'>('idle');
  const [recorded, setRecorded] = useState<Set<string>>(new Set());
  const [successWord, setSuccessWord] = useState<string | null>(null);
  const [micLevel, setMicLevel] = useState(0);
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const animationRef = useRef<number | null>(null);

  const updateStreak = () => {
    const today = new Date().toLocaleDateString();
    const lastDate = localStorage.getItem('last_practice_date');
    let streak = parseInt(localStorage.getItem('streak_count') || '0');
    if (lastDate !== today) {
      streak = (lastDate === new Date(Date.now() - 86400000).toLocaleDateString()) ? streak + 1 : 1;
      localStorage.setItem('streak_count', streak.toString());
      localStorage.setItem('last_practice_date', today);
    }
  };

  const handlePlay = async (idx: number) => {
    if (status !== 'idle') return;
    setActiveIndex(idx);
    setStatus('loading');
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
    try {
      const buffer = await geminiService.speak(sentences[idx].original, audioCtxRef.current);
      setStatus('playing');
      const source = audioCtxRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioCtxRef.current.destination);
      source.onended = () => startRecording();
      source.start();
    } catch { setStatus('idle'); }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      source.connect(analyser);
      
      const updateLevel = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        setMicLevel(data.reduce((a,b) => a+b) / data.length);
        animationRef.current = requestAnimationFrame(updateLevel);
      };
      updateLevel();

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
        const newRecorded = new Set(recorded).add(sentences[activeIndex!].id);
        setRecorded(newRecorded);
        setSuccessWord(["Great!", "Perfect!", "Wow!", "Awesome!"][Math.floor(Math.random()*4)]);
        setTimeout(() => setSuccessWord(null), 1500);
        setStatus('idle');
        if (newRecorded.size === sentences.length) updateStreak();
      };
      recorder.start();
      setStatus('recording');
      setTimeout(() => recorder.state === 'recording' && recorder.stop(), 3000);
    } catch { setStatus('idle'); }
  };

  return (
    <div className="w-full max-w-3xl pb-32">
      {successWord && <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none"><div className="bg-yellow-400 text-white px-10 py-5 rounded-full font-fredoka text-5xl shadow-2xl pop-in">{successWord}</div></div>}
      <div className="bg-white p-6 rounded-[2rem] shadow-sm border-2 border-sky-100 mb-8 flex justify-between items-center">
        <div><h2 className="text-xl font-fredoka text-slate-700">{title}</h2><p className="text-sm text-slate-500">{recorded.size}/{sentences.length} Stars Earned ⭐</p></div>
        <button onClick={onReset} className="text-slate-400 font-bold hover:text-red-500">Close</button>
      </div>
      <div className="space-y-4">
        {sentences.map((s, idx) => (
          <div key={s.id} onClick={() => handlePlay(idx)} className={`p-6 rounded-[2.5rem] border-4 transition-all cursor-pointer flex gap-5 items-start ${activeIndex === idx ? 'border-sky-400 scale-105 bg-sky-50' : 'border-white bg-white shadow-md'}`}>
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl ${recorded.has(s.id) ? 'bg-emerald-100 text-emerald-500' : 'bg-slate-50 text-slate-400'}`}>
              {status === 'loading' && activeIndex === idx ? '⌛' : status === 'playing' && activeIndex === idx ? '🔊' : status === 'recording' && activeIndex === idx ? '🎙️' : recorded.has(s.id) ? '⭐' : '▶️'}
            </div>
            <div className="flex-grow">
              <p className="text-xl font-bold text-slate-700">{s.original}</p>
              <p className="text-slate-400">{s.translation}</p>
              {status === 'recording' && activeIndex === idx && (
                <div className="mt-4 flex gap-1 h-4 items-end">
                  {[...Array(10)].map((_, i) => <div key={i} className="w-2 bg-sky-400 rounded-full" style={{ height: `${20 + Math.random() * micLevel * 2}%` }}></div>)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-white px-8 py-4 rounded-full shadow-2xl border-4 border-yellow-300 flex items-center gap-4">
        <div className="w-48 h-3 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-yellow-400 transition-all" style={{ width: `${(recorded.size/sentences.length)*100}%` }}></div></div>
        <span className="font-fredoka text-sky-500">{recorded.size} ⭐</span>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [state, setState] = useState<AppState>(AppState.LIBRARY);
  const [books, setBooks] = useState<Book[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [showBookModal, setShowBookModal] = useState(false);
  const [tempTitle, setTempTitle] = useState("");

  useEffect(() => {
    storageService.getAllBooks().then(setBooks);
    storageService.getAllLessons().then(setLessons);
  }, []);

  const handleUpload = async (title: string, doc: File, audio?: File) => {
    if (!activeBook) return;
    setState(AppState.LOADING);
    setLoadingMsg("AI is magic-ing your files...");
    try {
      const b64 = (f: File): Promise<string> => new Promise(r => {
        const reader = new FileReader(); reader.onload = () => r((reader.result as string).split(',')[1]); reader.readAsDataURL(f);
      });
      let newLesson: Lesson;
      if (audio) {
        const sentences = await geminiService.syncAudioWithText(await b64(doc), doc.type, await b64(audio), audio.type);
        newLesson = { id: `l-${Date.now()}`, bookId: activeBook.id, unit: 'Custom', title, sentences, audioUrl: `data:${audio.type};base64,${await b64(audio)}` };
      } else {
        const text = doc.type.startsWith('image/') ? await geminiService.extractTextFromImage(await b64(doc), doc.type) : await doc.text();
        const sentences = await geminiService.processDocument(text);
        newLesson = { id: `l-${Date.now()}`, bookId: activeBook.id, unit: 'Text', title, sentences, audioUrl: '' };
      }
      await storageService.saveLesson(newLesson);
      setLessons(prev => [...prev, newLesson]);
      setActiveLesson(newLesson);
      setState(AppState.LEARNING);
    } catch { setState(AppState.BOOK_DETAIL); }
  };

  const handleCreateBook = async () => {
    if (!tempTitle) return;
    const newBook = { id: `b-${Date.now()}`, title: tempTitle };
    await storageService.saveBook(newBook);
    setBooks(prev => [...prev, newBook]);
    setShowBookModal(false);
    setTempTitle("");
  };

  return (
    <div className="min-h-screen bg-sky-50 flex flex-col items-center">
      <Header />
      <main className="p-4 w-full max-w-4xl pt-10 flex flex-col items-center">
        {state === AppState.LIBRARY && (
          <HomeScreen books={books} onSelectBook={b => { setActiveBook(b); setState(AppState.BOOK_DETAIL); }} onAddBook={() => setShowBookModal(true)} onDeleteBook={(id, e) => { e.stopPropagation(); storageService.deleteBook(id).then(() => setBooks(prev => prev.filter(b => b.id !== id))); }} />
        )}
        {state === AppState.BOOK_DETAIL && activeBook && (
          <div className="w-full animate-in fade-in">
            <button onClick={() => setState(AppState.LIBRARY)} className="text-slate-400 font-bold mb-6 hover:text-sky-500">← Back</button>
            <div className="bg-white rounded-[3rem] p-8 shadow-xl">
              <div className="flex items-center gap-6 mb-8 border-b pb-6">
                <div className="text-6xl">📖</div>
                <div><h2 className="text-3xl font-fredoka text-slate-700">{activeBook.title}</h2><p className="text-slate-400 font-bold">{lessons.filter(l => l.bookId === activeBook.id).length} Articles</p></div>
              </div>
              <div className="space-y-4">
                {lessons.filter(l => l.bookId === activeBook.id).map(l => (
                  <div key={l.id} onClick={() => { setActiveLesson(l); setState(AppState.LEARNING); }} className="p-6 bg-slate-50 rounded-[2rem] flex justify-between items-center cursor-pointer hover:bg-sky-50 transition-all group">
                    <div className="flex items-center gap-4"><span className="text-2xl">{l.audioUrl ? '🎧' : '📄'}</span><span className="font-fredoka text-xl text-slate-700">{l.title}</span></div>
                    <button onClick={(e) => { e.stopPropagation(); storageService.deleteLesson(l.id).then(() => setLessons(prev => prev.filter(lesson => lesson.id !== l.id))); }} className="opacity-0 group-hover:opacity-100 text-red-400">🗑️</button>
                  </div>
                ))}
                <div onClick={() => setState(AppState.UPLOAD)} className="p-8 border-4 border-dashed border-slate-100 rounded-[2.5rem] text-center text-slate-300 font-fredoka text-xl hover:border-emerald-300 hover:text-emerald-500 cursor-pointer transition-all">+ Add New Article</div>
              </div>
            </div>
          </div>
        )}
        {state === AppState.UPLOAD && (
          <div className="w-full max-w-md bg-white p-10 rounded-[3rem] shadow-2xl">
            <h2 className="text-2xl font-fredoka text-slate-700 mb-6">Create New Article ✨</h2>
            <div className="space-y-4">
              <input placeholder="Article Title" className="w-full p-4 bg-slate-50 border rounded-2xl outline-none" onChange={e => setTempTitle(e.target.value)} />
              <div className="p-4 bg-sky-50 rounded-2xl">
                <p className="text-sky-600 font-bold mb-2">📄 Select File</p>
                <input type="file" onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(tempTitle || "Untitled", file);
                }} />
              </div>
              <button onClick={() => setState(AppState.BOOK_DETAIL)} className="w-full p-4 text-slate-400 font-bold">Cancel</button>
            </div>
          </div>
        )}
        {state === AppState.LEARNING && activeLesson && (
          <LessonScreen sentences={activeLesson.sentences} lessonId={activeLesson.id} title={activeLesson.title} onReset={() => setState(AppState.BOOK_DETAIL)} />
        )}
        {state === AppState.LOADING && <LoadingScreen message={loadingMsg} />}
      </main>

      {showBookModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-[3rem] p-10 w-full max-w-md shadow-2xl">
            <h3 className="text-3xl font-fredoka mb-6">New Book 📚</h3>
            <input autoFocus className="w-full bg-slate-50 border-2 rounded-2xl p-4 mb-8 outline-none focus:border-sky-400 font-bold" value={tempTitle} onChange={e => setTempTitle(e.target.value)} placeholder="Book Name" />
            <div className="flex gap-4">
              <button onClick={() => setShowBookModal(false)} className="flex-1 py-4 bg-slate-100 rounded-2xl font-bold">Cancel</button>
              <button onClick={handleCreateBook} className="flex-1 py-4 bg-sky-500 text-white rounded-2xl font-bold shadow-lg">Create ✨</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
