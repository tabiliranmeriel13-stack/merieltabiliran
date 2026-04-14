// components/OfflineContentManager.js
// UI component for managing offline content downloads and sync

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import offlineContentService from '../services/offlineContentService';
import { checkConnectivity } from '../config/database';

export default function OfflineContentManager() {
  const [isOnline, setIsOnline] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const loadStatus = async () => {
    const online = await checkConnectivity();
    setIsOnline(online);

    const count = await offlineContentService.getPendingSyncCount();
    setPendingSyncCount(count);

    const lastSync = await offlineContentService.getLastSyncTime();
    setLastSyncTime(lastSync);
  };

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert('No Internet', 'Please connect to the internet to sync data');
      return;
    }

    if (pendingSyncCount === 0) {
      Alert.alert('Nothing to Sync', 'All data is already synced');
      return;
    }

    setIsSyncing(true);
    setSyncProgress({ current: 0, total: pendingSyncCount, percentage: 0 });

    try {
      const result = await offlineContentService.syncPendingData((progress) => {
        setSyncProgress(progress);
      });

      setIsSyncing(false);
      setSyncProgress(null);
      Alert.alert(
        'Sync Complete',
        `${result.synced} items synced successfully${result.failed > 0 ? `, ${result.failed} failed` : ''}`
      );
      loadStatus();
    } catch (error) {
      setIsSyncing(false);
      setSyncProgress(null);
      Alert.alert('Sync Error', 'Failed to sync data: ' + error.message);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    return `${days} day${days > 1 ? 's' : ''} ago`;
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header with Gradient */}
      <LinearGradient
        colors={isOnline ? ['#4CAF50', '#45a049'] : ['#FF6B6B', '#EE5A6F']}
        style={styles.headerGradient}
      >
        <View style={styles.headerContent}>
          <View style={styles.statusBadge}>
            <Ionicons
              name={isOnline ? 'wifi' : 'wifi-off'}
              size={28}
              color="#fff"
            />
          </View>
          <Text style={styles.headerTitle}>
            {isOnline ? 'Connected' : 'Offline Mode'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isOnline
              ? 'All systems operational'
              : 'Working without internet'}
          </Text>
        </View>
      </LinearGradient>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={[styles.statCard, styles.statCardPrimary]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="cloud-upload-outline" size={24} color="#2196F3" />
          </View>
          <Text style={styles.statValue}>{pendingSyncCount}</Text>
          <Text style={styles.statLabel}>Pending Sync</Text>
        </View>

        <View style={[styles.statCard, styles.statCardSuccess]}>
          <View style={styles.statIconContainer}>
            <Ionicons name="checkmark-circle-outline" size={24} color="#4CAF50" />
          </View>
          <Text style={styles.statValue}>{formatDate(lastSyncTime)}</Text>
          <Text style={styles.statLabel}>Last Synced</Text>
        </View>
      </View>

      {/* Sync Action Card */}
      <View style={styles.actionCard}>
        <View style={styles.actionHeader}>
          <Ionicons name="sync-circle" size={32} color="#2196F3" />
          <View style={styles.actionHeaderText}>
            <Text style={styles.actionTitle}>Synchronization</Text>
            <Text style={styles.actionSubtitle}>
              Keep your quiz scores up to date
            </Text>
          </View>
        </View>

        {isSyncing ? (
          <View style={styles.syncingContainer}>
            <ActivityIndicator size="large" color="#2196F3" />
            {syncProgress && (
              <View style={styles.progressInfo}>
                <Text style={styles.progressText}>
                  Syncing {syncProgress.current} of {syncProgress.total}
                </Text>
                <View style={styles.progressBarContainer}>
                  <View 
                    style={[
                      styles.progressBar, 
                      { width: `${syncProgress.percentage}%` }
                    ]} 
                  />
                </View>
                <Text style={styles.progressPercentage}>
                  {syncProgress.percentage}%
                </Text>
              </View>
            )}
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={[
                styles.syncButton,
                (!isOnline || pendingSyncCount === 0) && styles.syncButtonDisabled,
              ]}
              onPress={handleSync}
              disabled={!isOnline || pendingSyncCount === 0}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={
                  !isOnline || pendingSyncCount === 0
                    ? ['#BDBDBD', '#9E9E9E']
                    : ['#2196F3', '#1976D2']
                }
                style={styles.syncButtonGradient}
              >
                <Ionicons name="sync" size={22} color="#fff" />
                <Text style={styles.syncButtonText}>Sync Now</Text>
              </LinearGradient>
            </TouchableOpacity>

            {pendingSyncCount > 0 && !isOnline && (
              <View style={styles.warningBanner}>
                <Ionicons name="alert-circle" size={20} color="#FF9800" />
                <Text style={styles.warningText}>
                  Connect to internet to sync your quiz scores
                </Text>
              </View>
            )}

            {pendingSyncCount === 0 && (
              <View style={styles.successBanner}>
                <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
                <Text style={styles.successText}>
                  All quiz scores are synced
                </Text>
              </View>
            )}
          </>
        )}
      </View>

      {/* How It Works Section */}
      <View style={styles.infoCard}>
        <View style={styles.infoHeader}>
          <Ionicons name="information-circle" size={24} color="#2196F3" />
          <Text style={styles.infoHeaderText}>How It Works</Text>
        </View>

        <View style={styles.infoSteps}>
          <View style={styles.infoStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Take Quizzes Anytime</Text>
              <Text style={styles.stepDescription}>
                Complete quizzes online or offline - your scores are always saved
              </Text>
            </View>
          </View>

          <View style={styles.infoStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Automatic Saving</Text>
              <Text style={styles.stepDescription}>
                Offline scores are stored locally on your device
              </Text>
            </View>
          </View>

          <View style={styles.infoStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Auto-Sync</Text>
              <Text style={styles.stepDescription}>
                When online, scores automatically sync to your teacher
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  headerGradient: {
    paddingTop: 40,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    alignItems: 'center',
  },
  statusBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: -30,
    marginBottom: 20,
    gap: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  statCardPrimary: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  statCardSuccess: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  actionCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  actionHeaderText: {
    marginLeft: 12,
    flex: 1,
  },
  actionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  syncButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
  },
  syncButtonDisabled: {
    opacity: 0.6,
  },
  syncButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  syncingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  progressInfo: {
    width: '100%',
    marginTop: 16,
  },
  progressText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#2196F3',
    borderRadius: 4,
  },
  progressPercentage: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9800',
  },
  warningText: {
    fontSize: 13,
    color: '#E65100',
    marginLeft: 8,
    flex: 1,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#4CAF50',
  },
  successText: {
    fontSize: 13,
    color: '#2E7D32',
    marginLeft: 8,
    flex: 1,
  },
  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  infoHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  infoSteps: {
    gap: 16,
  },
  infoStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  stepContent: {
    flex: 1,
    paddingTop: 2,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  stepDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  bottomSpacer: {
    height: 20,
  },
});
