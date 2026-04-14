// services/offlineContentService.js
// Manages offline quiz submission and synchronization

import AsyncStorage from '@react-native-async-storage/async-storage';
import { checkConnectivity } from '../config/database';
import databaseService from './databaseService';

const CACHE_KEYS = {
  LESSONS: 'cached_lessons',
  QUIZZES: 'cached_quizzes',
  PENDING_SYNC: 'pending_sync_data',
  LAST_SYNC: 'last_sync_timestamp',
};

class OfflineContentService {
  constructor() {
    this.syncInProgress = false;
  }

  // ==================== CONTENT DOWNLOAD ====================
  // Download functionality removed - app works online/offline automatically

  // ==================== CONTENT RETRIEVAL ====================

  /**
   * Get lessons (from cache if offline, from server if online)
   */
  async getLessons() {
    const isOnline = await checkConnectivity();
    
    if (isOnline) {
      try {
        const lessons = await databaseService.getLessons();
        // Update cache
        await AsyncStorage.setItem(CACHE_KEYS.LESSONS, JSON.stringify(lessons));
        return lessons;
      } catch (error) {
        console.log('⚠️ Failed to fetch online, using cache');
      }
    }
    
    // Return cached data
    const cached = await AsyncStorage.getItem(CACHE_KEYS.LESSONS);
    return cached ? JSON.parse(cached) : [];
  }

  /**
   * Get quizzes (from cache if offline, from server if online)
   */
  async getQuizzes(lessonId = null) {
    const isOnline = await checkConnectivity();
    
    if (isOnline) {
      try {
        const quizzes = await databaseService.getQuizzes(lessonId);
        // Update cache
        await AsyncStorage.setItem(CACHE_KEYS.QUIZZES, JSON.stringify(quizzes));
        return quizzes;
      } catch (error) {
        console.log('⚠️ Failed to fetch online, using cache');
      }
    }
    
    // Return cached data
    const cached = await AsyncStorage.getItem(CACHE_KEYS.QUIZZES);
    const allQuizzes = cached ? JSON.parse(cached) : [];
    
    if (lessonId) {
      return allQuizzes.filter(q => q.lessonId === lessonId || q.lesson_id === lessonId);
    }
    
    return allQuizzes;
  }

  // Local media paths removed - using direct URLs from server

  // ==================== QUIZ SUBMISSION & SYNC ====================

  /**
   * Submit quiz (saves locally if offline, syncs when online)
   */
  async submitQuiz(userId, quizId, answers, score) {
    const isOnline = await checkConnectivity();
    
    const submission = {
      userId,
      quizId,
      answers,
      score,
      timestamp: new Date().toISOString(),
      synced: false,
    };
    
    if (isOnline) {
      try {
        // Submit directly to server
        await databaseService.submitQuizAnswer(userId, quizId, answers, score);
        submission.synced = true;
        console.log('✅ Quiz submitted online');
      } catch (error) {
        console.log('⚠️ Failed to submit online, saving for later sync');
        await this.addToPendingSync('quiz_submission', submission);
      }
    } else {
      // Save for later sync
      console.log('📴 Offline: Saving quiz for later sync');
      await this.addToPendingSync('quiz_submission', submission);
    }
    
    return submission;
  }

  /**
   * Add data to pending sync queue
   */
  async addToPendingSync(type, data) {
    try {
      const pending = await this.getPendingSync();
      pending.push({
        type,
        data,
        timestamp: new Date().toISOString(),
      });
      await AsyncStorage.setItem(CACHE_KEYS.PENDING_SYNC, JSON.stringify(pending));
      console.log(`📝 Added to sync queue: ${type}`);
    } catch (error) {
      console.error('❌ Error adding to pending sync:', error);
    }
  }

  /**
   * Get pending sync data
   */
  async getPendingSync() {
    try {
      const data = await AsyncStorage.getItem(CACHE_KEYS.PENDING_SYNC);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Sync all pending data to server
   */
  async syncPendingData(onProgress = null) {
    if (this.syncInProgress) {
      console.log('⚠️ Sync already in progress');
      return { success: false, message: 'Sync already in progress' };
    }
    
    const isOnline = await checkConnectivity();
    if (!isOnline) {
      console.log('📴 Cannot sync: No internet connection');
      return { success: false, message: 'No internet connection' };
    }
    
    this.syncInProgress = true;
    
    try {
      const pending = await this.getPendingSync();
      
      if (pending.length === 0) {
        console.log('✅ Nothing to sync');
        this.syncInProgress = false;
        return { success: true, synced: 0, message: 'Nothing to sync' };
      }
      
      console.log(`🔄 Syncing ${pending.length} items...`);
      
      let synced = 0;
      const failed = [];
      
      // Import Firebase functions here to avoid circular dependencies
      const { db, auth } = require('../firebase');
      const { addDoc, collection, serverTimestamp } = require('firebase/firestore');

      // Must be signed in to sync
      const currentUser = auth.currentUser;
      if (!currentUser) {
        this.syncInProgress = false;
        console.log('⚠️ Cannot sync: user not signed in');
        return { success: false, message: 'User not signed in' };
      }
      
      for (let i = 0; i < pending.length; i++) {
        const item = pending[i];
        
        try {
          if (item.type === 'quiz_submission') {
            const { answers } = item.data;
            const quizData = answers.quizData;
            
            // Save to Firebase progress collection
            // Always inject uid (Firebase auth UID) so security rules pass
            await addDoc(collection(db, "progress"), {
              ...quizData,
              uid: currentUser.uid,
              timestamp: serverTimestamp()
            });
            
            synced++;
            console.log(`✅ Synced quiz submission ${i + 1}/${pending.length}`);
          }
          
          if (onProgress) {
            onProgress({
              current: i + 1,
              total: pending.length,
              percentage: Math.round(((i + 1) / pending.length) * 100),
              item: item.type
            });
          }
        } catch (error) {
          console.error(`❌ Failed to sync item ${i + 1}:`, error);
          failed.push(item);
        }
      }
      
      // Update pending sync (keep only failed items)
      await AsyncStorage.setItem(CACHE_KEYS.PENDING_SYNC, JSON.stringify(failed));
      
      // Update last sync timestamp
      await AsyncStorage.setItem(CACHE_KEYS.LAST_SYNC, new Date().toISOString());
      
      this.syncInProgress = false;
      
      console.log(`✅ Sync complete: ${synced} synced, ${failed.length} failed`);
      
      return {
        success: true,
        synced,
        failed: failed.length,
        message: `Synced ${synced} items successfully`
      };
    } catch (error) {
      this.syncInProgress = false;
      console.error('❌ Sync error:', error);
      throw error;
    }
  }

  /**
   * Get last sync timestamp
   */
  async getLastSyncTime() {
    const timestamp = await AsyncStorage.getItem(CACHE_KEYS.LAST_SYNC);
    return timestamp ? new Date(timestamp) : null;
  }

  /**
   * Get pending sync count
   */
  async getPendingSyncCount() {
    const pending = await this.getPendingSync();
    return pending.length;
  }

  // ==================== CACHE MANAGEMENT ====================

  /**
   * Clear pending sync data only
   */
  async clearCache() {
    try {
      await AsyncStorage.multiRemove([
        CACHE_KEYS.LESSONS,
        CACHE_KEYS.QUIZZES,
      ]);
      
      console.log('✅ Cache cleared');
      return { success: true };
    } catch (error) {
      console.error('❌ Error clearing cache:', error);
      throw error;
    }
  }

  /**
   * Get cache size (pending sync data only)
   */
  async getCacheSize() {
    try {
      const pendingData = await AsyncStorage.getItem(CACHE_KEYS.PENDING_SYNC);
      const size = pendingData ? new Blob([pendingData]).size : 0;
      
      return {
        bytes: size,
        mb: (size / (1024 * 1024)).toFixed(2),
      };
    } catch (error) {
      return { bytes: 0, mb: '0.00' };
    }
  }
}

export default new OfflineContentService();
