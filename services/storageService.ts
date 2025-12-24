
import { Lesson, Book } from "../types";

const DB_NAME = 'KiddoSpeakDB';
const STORE_LESSONS = 'lessons';
const STORE_BOOKS = 'books';
const DB_VERSION = 2;

export const storageService = {
  getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_LESSONS)) {
          db.createObjectStore(STORE_LESSONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_BOOKS)) {
          db.createObjectStore(STORE_BOOKS, { keyPath: 'id' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async saveBook(book: Book): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_BOOKS, 'readwrite');
      const store = transaction.objectStore(STORE_BOOKS);
      const request = store.put(book);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getAllBooks(): Promise<Book[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE_BOOKS, 'readonly').objectStore(STORE_BOOKS).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async deleteBook(id: string): Promise<void> {
    const db = await this.getDB();
    const lessons = await this.getAllLessons();
    const lessonsToDelete = lessons.filter(l => l.bookId === id);
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_BOOKS, STORE_LESSONS], 'readwrite');
      transaction.objectStore(STORE_BOOKS).delete(id);
      const lessonStore = transaction.objectStore(STORE_LESSONS);
      lessonsToDelete.forEach(l => lessonStore.delete(l.id));
      
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  },

  async saveLesson(lesson: Lesson): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_LESSONS, 'readwrite');
      const store = transaction.objectStore(STORE_LESSONS);
      const request = store.put(lesson);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async getAllLessons(): Promise<Lesson[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE_LESSONS, 'readonly').objectStore(STORE_LESSONS).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  async deleteLesson(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE_LESSONS, 'readwrite').objectStore(STORE_LESSONS).delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};
