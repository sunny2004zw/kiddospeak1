
import React from 'react';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ message = "Magic is happening..." }) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="relative w-40 h-40 mb-10">
        {/* Animated clouds/rings */}
        <div className="absolute inset-0 border-8 border-sky-100 rounded-[2rem] animate-pulse scale-110"></div>
        <div className="absolute inset-0 border-8 border-yellow-400 rounded-[2rem] border-t-transparent animate-spin duration-700"></div>
        <div className="absolute inset-0 flex items-center justify-center text-6xl drop-shadow-lg">
          🧙‍♂️
        </div>
      </div>
      <h3 className="text-3xl font-fredoka text-sky-600 animate-pulse tracking-wide">
        {message}
      </h3>
      <p className="text-slate-500 mt-4 font-medium bg-white px-6 py-2 rounded-full shadow-sm">
        Taking extra care to make it perfect! ✨
      </p>
    </div>
  );
};
