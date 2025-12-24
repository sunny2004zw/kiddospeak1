
import React, { useState, useRef, useEffect } from 'react';
import { Sentence } from '../types';
import { geminiService } from '../services/geminiService';

interface LessonScreenProps {
  sentences: Sentence[];
  lessonId: string;
  onReset: () => void;
  onComplete: (id: string) => void;
  audioUrl?: string | null;
  title?: string;
}

type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'recording' | 'error' | 'playing_self';

export const LessonScreen: React.FC<LessonScreenProps> = ({ sentences, lessonId, onReset, onComplete, audioUrl, title }) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [recordedSentences, setRecordedSentences] = useState<Set<string>>(new Set());
  const [recordedUrls, setRecordedUrls] = useState<Record<string, string>>({});
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);
  const [micLevel, setMicLevel] = useState(0);
  const [maxMicLevel, setMaxMicLevel] = useState(0);
  const [successWord, setSuccessWord] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const successWords = ["Amazing!", "Brilliant!", "Cool!", "Great!", "Perfect!", "Wow!", "Wonderful!"];

  useEffect(() => {
    const initAudio = () => {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    };
    window.addEventListener('click', initAudio, { once: true });

    if (audioUrl) {
      audioElRef.current = new Audio(audioUrl);
      audioElRef.current.onended = () => {
        setStatus('idle');
        startRecording();
      };
    }

    return () => {
      if (audioCtxRef.current) audioCtxRef.current.close();
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      stopRecording();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      startTimeRef.current = Date.now();
      setMaxMicLevel(0);

      const audioChunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => audioChunks.push(e.data);

      const updateMicLevel = () => {
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setMicLevel(average);
        setMaxMicLevel(prev => Math.max(prev, average));
        animationFrameRef.current = requestAnimationFrame(updateMicLevel);
      };
      updateMicLevel();

      mediaRecorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        
        const duration = Date.now() - startTimeRef.current;
        if (duration < 800) {
          alert("Oops! Speak a bit longer so I can hear you! 🎤");
          setStatus('idle');
          return;
        }

        if (maxMicLevel < 5) {
          alert("I can't hear you! Try to speak louder next time. 🔊");
          // We still count it, but warn them
        }

        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);

        if (activeIndex !== null) {
          const sentenceId = sentences[activeIndex].id;
          setRecordedUrls(prev => ({ ...prev, [sentenceId]: audioUrl }));
          const newRecorded = new Set(recordedSentences);
          newRecorded.add(sentenceId);
          setRecordedSentences(newRecorded);
          
          // Trigger success word
          setSuccessWord(successWords[Math.floor(Math.random() * successWords.length)]);
          setTimeout(() => setSuccessWord(null), 1500);

          if (newRecorded.size === sentences.length && !sessionCompleted) {
            setSessionCompleted(true);
            updateStreak();
            onComplete(lessonId);
          }
        }
        setStatus('idle');
      };

      mediaRecorder.start();
      setStatus('recording');
    } catch (err) {
      console.error("Mic error", err);
      setStatus('error');
    }
  };

  const updateStreak = () => {
    const today = new Date().toLocaleDateString();
    const lastDate = localStorage.getItem('last_practice_date');
    let streak = parseInt(localStorage.getItem('streak_count') || '0');

    if (lastDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastDate === yesterday.toLocaleDateString()) {
        streak += 1;
      } else {
        streak = 1;
      }
      localStorage.setItem('streak_count', streak.toString());
      localStorage.setItem('last_practice_date', today);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const playSelf = (sentenceId: string) => {
    const url = recordedUrls[sentenceId];
    if (!url) return;
    setStatus('playing_self');
    const audio = new Audio(url);
    audio.onended = () => setStatus('idle');
    audio.play();
  };

  const handlePlay = async (index: number) => {
    if (status === 'recording' || status === 'loading' || status === 'playing_self') return;
    if (status === 'playing' && activeIndex === index) {
      if (audioElRef.current) audioElRef.current.pause();
      if (currentSourceRef.current) currentSourceRef.current.stop();
      setStatus('idle');
      return;
    }
    
    setActiveIndex(index);
    setStatus('loading');
    const sentence = sentences[index];

    try {
      if (audioUrl && audioElRef.current && sentence.start !== undefined && sentence.end !== undefined) {
        const audio = audioElRef.current;
        audio.currentTime = sentence.start;
        const checkTime = () => {
          if (audio.currentTime >= (sentence.end || 0)) {
            audio.pause();
            audio.removeEventListener('timeupdate', checkTime);
            setStatus('idle');
            startRecording();
          }
        };
        audio.addEventListener('timeupdate', checkTime);
        await audio.play();
        setStatus('playing');
      } else {
        const ctx = audioCtxRef.current || new (window.AudioContext || (window as any).webkitAudioContext)();
        const audioBuffer = await geminiService.speak(sentence.original, ctx);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        source.onended = () => {
          setStatus('idle');
          startRecording();
        };
        currentSourceRef.current = source;
        setStatus('playing');
        source.start(0);
      }
    } catch (err) {
      setStatus('error');
    }
  };

  return (
    <div className="w-full max-w-3xl animate-in fade-in duration-500 pb-32">
      {successWord && (
        <div className="fixed inset-0 pointer-events-none z-[200] flex items-center justify-center">
          <div className="bg-yellow-400 text-white px-12 py-6 rounded-full font-fredoka text-6xl shadow-2xl pop-in">
            {successWord}
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-8 bg-white p-6 rounded-[2rem] shadow-sm border-2 border-sky-100 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg transition-colors ${status === 'recording' ? 'bg-red-500 animate-pulse' : 'bg-sky-500'}`}>
            {status === 'recording' ? '🎙️' : '📚'}
          </div>
          <div>
            <h2 className="text-xl font-fredoka text-slate-700">{title || 'Lesson'}</h2>
            <p className="text-sm text-slate-500">Listen, Speak, Collect Stars!</p>
          </div>
        </div>
        <button onClick={onReset} className="relative z-10 bg-slate-50 hover:bg-red-50 text-slate-400 hover:text-red-500 px-5 py-2 rounded-2xl transition-all font-bold">
          Close
        </button>
      </div>

      {sessionCompleted && (
        <div className="mb-8 bg-gradient-to-br from-emerald-400 to-emerald-600 text-white p-10 rounded-[3rem] shadow-xl animate-in zoom-in-95 flex flex-col items-center text-center">
          <div className="text-7xl mb-4 animate-bounce">🏆</div>
          <h3 className="text-3xl font-fredoka mb-2">Amazing Reader!</h3>
          <p className="font-bold text-lg opacity-90">Every sentence is recorded. You earned all the stars! ⭐</p>
          <button onClick={onReset} className="mt-8 bg-white text-emerald-600 px-12 py-3 rounded-full font-fredoka text-xl hover:scale-105 transition-transform shadow-lg">Back Home</button>
        </div>
      )}

      <div className="space-y-4">
        {sentences.map((sentence, idx) => {
          const isActive = activeIndex === idx;
          const isDone = recordedSentences.has(sentence.id);
          return (
            <div 
              key={sentence.id}
              className={`group bg-white p-6 rounded-[2.5rem] shadow-md border-4 transition-all duration-300 transform cursor-pointer relative
                ${isActive ? 'border-sky-400 scale-[1.02]' : 'border-white hover:border-yellow-200'}
                ${isDone && !isActive ? 'opacity-80' : 'opacity-100'}
              `}
              onClick={() => handlePlay(idx)}
            >
              <div className="flex items-start gap-5">
                <div className={`w-14 h-14 flex-shrink-0 rounded-[1.2rem] flex items-center justify-center text-2xl transition-all
                  ${isActive && status === 'loading' ? 'bg-slate-50 animate-pulse' : ''}
                  ${isActive && (status === 'playing' || status === 'recording') ? 'bg-sky-500 text-white' : 'bg-slate-50 text-slate-400 group-hover:bg-yellow-400 group-hover:text-white'}
                  ${isDone ? 'bg-emerald-100 text-emerald-500 shadow-inner' : ''}
                `}>
                  {isActive ? (
                    status === 'loading' ? '⌛' : status === 'playing' ? '🔊' : status === 'recording' ? '🎙️' : status === 'playing_self' ? '🎧' : '▶️'
                  ) : (isDone ? '⭐' : '▶️')}
                </div>
                
                <div className="flex-grow">
                  <div className="flex justify-between items-start">
                    <div className="flex-grow">
                      <p className={`text-xl font-bold leading-relaxed mb-1 transition-colors ${isActive ? 'text-sky-600' : 'text-slate-700'}`}>
                        {sentence.original}
                      </p>
                      <p className="text-slate-400 font-medium text-sm">{sentence.translation}</p>
                    </div>
                    {isDone && !isActive && recordedUrls[sentence.id] && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); playSelf(sentence.id); }}
                        className="ml-4 w-10 h-10 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                        title="Listen to your voice"
                      >
                        🎧
                      </button>
                    )}
                  </div>

                  {isActive && status === 'recording' && (
                    <div className="mt-4 p-4 rounded-3xl bg-sky-50 border-2 border-sky-100 animate-in slide-in-from-top-2">
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                           <span className="font-fredoka text-sky-600 flex items-center gap-2">
                             <span className="w-2 h-2 bg-red-500 rounded-full animate-ping"></span> I'm Listening...
                           </span>
                           <button onClick={(e) => { e.stopPropagation(); stopRecording(); }} className="bg-red-500 text-white px-6 py-1.5 rounded-full text-xs font-bold shadow-md">Stop ⏹️</button>
                        </div>
                        <div className="flex items-end justify-center gap-1 h-8">
                          {[...Array(12)].map((_, i) => (
                            <div 
                              key={i} 
                              className="w-2 bg-sky-400 rounded-full transition-all duration-75"
                              style={{ height: `${Math.max(15, (micLevel * (0.5 + Math.random() * 1.5)))}%` }}
                            ></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {isDone && !isActive && (
                    <div className="absolute top-2 right-6 text-yellow-400 text-xl animate-in fade-in zoom-in duration-500">⭐</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 bg-white px-10 py-5 rounded-[2.5rem] shadow-2xl border-4 border-yellow-300 z-50 flex items-center gap-8">
        <div className="flex flex-col">
          <span className="text-[10px] font-fredoka text-slate-400 uppercase tracking-widest leading-none mb-2">Stars Collected</span>
          <div className="w-56 h-4 bg-slate-100 rounded-full overflow-hidden border-2 border-slate-50 relative">
            <div 
              className={`h-full bg-gradient-to-r from-yellow-300 to-yellow-500 transition-all duration-700 ${recordedSentences.size > 0 ? 'progress-glow' : ''}`} 
              style={{ width: `${(recordedSentences.size / sentences.length) * 100}%` }} 
            />
          </div>
        </div>
        <div className="text-3xl font-fredoka text-sky-500 flex items-center gap-2">
          {recordedSentences.size} <span className="text-yellow-400 animate-pulse">⭐</span>
        </div>
      </div>
    </div>
  );
};
