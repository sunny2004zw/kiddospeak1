
import React, { useState, useEffect } from 'react';

export const Header: React.FC = () => {
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const lastDate = localStorage.getItem('last_practice_date');
    const today = new Date().toLocaleDateString();
    let currentStreak = parseInt(localStorage.getItem('streak_count') || '0');

    if (lastDate === today) {
      // Already practiced today
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastDate === yesterday.toLocaleDateString()) {
        // Continued streak (count will be updated when lesson completes, just display current)
      } else {
        // Streak broken or first time
        if (lastDate) currentStreak = 0;
      }
    }
    setStreak(currentStreak);
  }, []);

  return (
    <header className="bg-white shadow-sm border-b-4 border-yellow-300 p-4 sticky top-0 z-50">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-400 p-2 rounded-2xl rotate-3 shadow-md">
            <span className="text-3xl">⭐</span>
          </div>
          <h1 className="text-3xl font-fredoka text-sky-500 tracking-wider">
            Kiddo<span className="text-yellow-500">Speak</span>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {streak > 0 && (
            <div className="flex items-center gap-1 bg-orange-50 px-4 py-2 rounded-full border-2 border-orange-100 animate-in slide-in-from-right-10">
              <span className="text-xl">🔥</span>
              <span className="font-fredoka text-orange-500">{streak} Day Streak!</span>
            </div>
          )}
          <div className="hidden sm:flex items-center gap-2 text-sky-600 font-bold">
            <span>Let's Learn!</span>
            <div className="w-8 h-8 bg-sky-100 rounded-full flex items-center justify-center animate-bounce">
              🎈
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
