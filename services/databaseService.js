// services/databaseService.js
// Unified database service that switches between Firebase and MySQL

import { auth as firebaseAuth, db as firebaseDb } from '../firebase';
import mysqlService from './mysqlService';
import { getActiveDatabase } from '../config/database';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

class DatabaseService {
  constructor() {
    this.currentDb = null;
  }

  async init() {
    this.currentDb = await getActiveDatabase();
    return this.currentDb;
  }

  // Auth Methods
  async register(email, password, role, additionalData = {}) {
    const db = await this.init();
    
    if (db === 'firebase') {
      const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      const user = userCredential.user;
      
      await setDoc(doc(firebaseDb, 'users', user.uid), {
        email,
        role,
        ...additionalData,
        createdAt: new Date().toISOString(),
      });
      
      return { uid: user.uid, email, role };
    } else {
      const result = await mysqlService.register(email, password, role, additionalData);
      await AsyncStorage.setItem('user_session', JSON.stringify(result.user));
      return result.user;
    }
  }

  async login(email, password) {
    const db = await this.init();
    
    if (db === 'firebase') {
      const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const user = userCredential.user;
      const docSnap = await getDoc(doc(firebaseDb, 'users', user.uid));
      
      return {
        uid: user.uid,
        email: user.email,
        ...docSnap.data(),
      };
    } else {
      const result = await mysqlService.login(email, password);
      await AsyncStorage.setItem('user_session', JSON.stringify(result.user));
      return result.user;
    }
  }

  async logout() {
    const db = await this.init();
    
    if (db === 'firebase') {
      await firebaseSignOut(firebaseAuth);
    } else {
      const session = await AsyncStorage.getItem('user_session');
      if (session) {
        const user = JSON.parse(session);
        await mysqlService.logout(user.id);
      }
      await AsyncStorage.removeItem('user_session');
    }
  }

  async getCurrentUser() {
    const db = await this.init();
    
    if (db === 'firebase') {
      const user = firebaseAuth.currentUser;
      if (!user) return null;
      
      const docSnap = await getDoc(doc(firebaseDb, 'users', user.uid));
      return docSnap.exists() ? { uid: user.uid, ...docSnap.data() } : null;
    } else {
      const session = await AsyncStorage.getItem('user_session');
      return session ? JSON.parse(session) : null;
    }
  }

  // User Methods
  async getUser(userId) {
    const db = await this.init();
    
    if (db === 'firebase') {
      const docSnap = await getDoc(doc(firebaseDb, 'users', userId));
      return docSnap.exists() ? { uid: docSnap.id, ...docSnap.data() } : null;
    } else {
      const result = await mysqlService.getUser(userId);
      return result.user;
    }
  }

  async updateUser(userId, data) {
    const db = await this.init();
    
    if (db === 'firebase') {
      await updateDoc(doc(firebaseDb, 'users', userId), data);
      return { success: true };
    } else {
      return await mysqlService.updateUser(userId, data);
    }
  }

  async getAllUsers(role = null) {
    const db = await this.init();
    
    if (db === 'firebase') {
      let q = collection(firebaseDb, 'users');
      if (role) {
        q = query(q, where('role', '==', role));
      }
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
    } else {
      const result = await mysqlService.getAllUsers(role);
      return result.users;
    }
  }

  // Lesson Methods
  async getLessons() {
    const db = await this.init();
    
    if (db === 'firebase') {
      const snapshot = await getDocs(collection(firebaseDb, 'lessons'));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } else {
      const result = await mysqlService.getLessons();
      return result.lessons;
    }
  }

  async getLesson(lessonId) {
    const db = await this.init();
    
    if (db === 'firebase') {
      const docSnap = await getDoc(doc(firebaseDb, 'lessons', lessonId));
      return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
    } else {
      const result = await mysqlService.getLesson(lessonId);
      return result.lesson;
    }
  }

  async createLesson(data) {
    const db = await this.init();
    
    if (db === 'firebase') {
      const docRef = doc(collection(firebaseDb, 'lessons'));
      await setDoc(docRef, { ...data, createdAt: new Date().toISOString() });
      return { id: docRef.id, ...data };
    } else {
      return await mysqlService.createLesson(data);
    }
  }

  async updateLesson(lessonId, data) {
    const db = await this.init();
    
    if (db === 'firebase') {
      await updateDoc(doc(firebaseDb, 'lessons', lessonId), data);
      return { success: true };
    } else {
      return await mysqlService.updateLesson(lessonId, data);
    }
  }

  async deleteLesson(lessonId) {
    const db = await this.init();
    
    if (db === 'firebase') {
      await deleteDoc(doc(firebaseDb, 'lessons', lessonId));
      return { success: true };
    } else {
      return await mysqlService.deleteLesson(lessonId);
    }
  }

  // Add more methods as needed for quizzes, progress, etc.
  
}

export default new DatabaseService();
