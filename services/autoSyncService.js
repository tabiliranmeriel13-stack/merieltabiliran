// services/autoSyncService.js
// Automatic background synchronization service

import NetInfo from '@react-native-community/netinfo';
import offlineContentService from './offlineContentService';
import AsyncStorage from '@react-native-async-storage/async-storage';

class AutoSyncService {
  constructor() {
    this.unsubscribe = null;
    this.isEnabled = true;
    this.lastSyncAttempt = null;
    this.syncInterval = 5 * 60 * 1000; // 5 minutes
  }

  /**
   * Start auto-sync service
   */
  start() {
    console.log('🔄 Auto-sync service started');
    
    // Listen for network state changes
    this.unsubscribe = NetInfo.addEventListener(state => {
      this.handleNetworkChange(state);
    });

    // Check immediately
    this.checkAndSync();
  }

  /**
   * Stop auto-sync service
   */
  stop() {
    console.log('⏹️ Auto-sync service stopped');
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
  }

  /**
   * Handle network state changes
   */
  async handleNetworkChange(state) {
    if (!this.isEnabled) return;

    const isConnected = state.isConnected && state.isInternetReachable;
    
    if (isConnected) {
      console.log('📶 Network connected - checking for pending sync');
      
      // Wait a bit to ensure stable connection
      setTimeout(() => {
        this.checkAndSync();
      }, 2000);
    } else {
      console.log('📴 Network disconnected');
    }
  }

  /**
   * Check if sync is needed and perform it
   */
  async checkAndSync() {
    try {
      // Check if enough time has passed since last sync attempt
      if (this.lastSyncAttempt) {
        const timeSinceLastSync = Date.now() - this.lastSyncAttempt;
        if (timeSinceLastSync < this.syncInterval) {
          console.log('⏳ Too soon since last sync attempt');
          return;
        }
      }

      this.lastSyncAttempt = Date.now();

      // Check if there's anything to sync
      const pendingCount = await offlineContentService.getPendingSyncCount();
      
      if (pendingCount === 0) {
        console.log('✅ Nothing to sync');
        return;
      }

      console.log(`🔄 Auto-syncing ${pendingCount} items...`);

      // Perform sync
      const result = await offlineContentService.syncPendingData();
      
      if (result.success) {
        console.log(`✅ Auto-sync complete: ${result.synced} items synced`);
        
        // Show notification (optional)
        await this.showSyncNotification(result);
      }
    } catch (error) {
      console.error('❌ Auto-sync error:', error);
    }
  }

  /**
   * Show sync notification
   */
  async showSyncNotification(result) {
    try {
      // Store notification for UI to display
      await AsyncStorage.setItem('last_sync_notification', JSON.stringify({
        timestamp: new Date().toISOString(),
        synced: result.synced,
        failed: result.failed,
      }));
    } catch (error) {
      console.error('Error storing sync notification:', error);
    }
  }

  /**
   * Enable auto-sync
   */
  enable() {
    this.isEnabled = true;
    console.log('✅ Auto-sync enabled');
  }

  /**
   * Disable auto-sync
   */
  disable() {
    this.isEnabled = false;
    console.log('⏸️ Auto-sync disabled');
  }

  /**
   * Force sync now
   */
  async syncNow() {
    this.lastSyncAttempt = null; // Reset to allow immediate sync
    await this.checkAndSync();
  }
}

export default new AutoSyncService();
