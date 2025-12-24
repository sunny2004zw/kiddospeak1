
export interface Book {
  id: string;
  title: string;
  isPreloaded?: boolean;
}

export interface Sentence {
  id: string;
  original: string;
  translation: string;
  start?: number; 
  end?: number;   
}

export interface Lesson {
  id: string;
  bookId: string;
  title: string;
  unit: string;
  sentences: Sentence[];
  audioUrl: string; 
  isPreloaded?: boolean;
  totalCompletions?: number; // Total times read across all time
  lastCompletedAt?: string;  // ISO string of the last completion date
}

export enum AppState {
  LIBRARY = 'LIBRARY',
  BOOK_DETAIL = 'BOOK_DETAIL',
  LOADING = 'LOADING',
  LEARNING = 'LEARNING',
  UPLOAD = 'UPLOAD',
  ERROR = 'ERROR'
}
