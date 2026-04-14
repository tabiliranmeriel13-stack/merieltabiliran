// components/DatabaseModeSelector.js
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { getDatabaseMode, setDatabaseMode, DB_MODE, checkConnectivity } from '../config/database';

export default function DatabaseModeSelector() {
  const [currentMode, setCurrentMode] = useState(DB_MODE.AUTO);
  const [isOnline, setIsOnline] = useState(null);

  useEffect(() => {
    loadCurrentMode();
    checkConnection();
  }, []);

  const loadCurrentMode = async () => {
    const mode = await getDatabaseMode();
    setCurrentMode(mode);
  };

  const checkConnection = async () => {
    const online = await checkConnectivity();
    setIsOnline(online);
  };

  const handleModeChange = async (mode) => {
    const success = await setDatabaseMode(mode);
    if (success) {
      setCurrentMode(mode);
      Alert.alert(
        'Database Mode Changed',
        `Now using: ${mode === DB_MODE.FIREBASE ? 'Firebase (Online)' : mode === DB_MODE.MYSQL ? 'MySQL (Offline)' : 'Auto (Smart Switch)'}`,
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert('Error', 'Failed to change database mode');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Database Mode</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Connection Status:</Text>
        <View style={[styles.statusIndicator, { backgroundColor: isOnline ? '#4CAF50' : '#F44336' }]} />
        <Text style={styles.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
      </View>

      <View style={styles.pickerContainer}>
        <Picker
          selectedValue={currentMode}
          onValueChange={handleModeChange}
          style={styles.picker}
        >
          <Picker.Item label="Auto (Smart Switch)" value={DB_MODE.AUTO} />
          <Picker.Item label="Firebase (Online Only)" value={DB_MODE.FIREBASE} />
          <Picker.Item label="MySQL (Offline Only)" value={DB_MODE.MYSQL} />
        </Picker>
      </View>

      <Text style={styles.description}>
        {currentMode === DB_MODE.AUTO && 'Automatically switches between Firebase and MySQL based on connectivity'}
        {currentMode === DB_MODE.FIREBASE && 'Always uses Firebase (requires internet connection)'}
        {currentMode === DB_MODE.MYSQL && 'Always uses local XAMPP MySQL database (works offline)'}
      </Text>

      <TouchableOpacity style={styles.refreshButton} onPress={checkConnection}>
        <Text style={styles.refreshButtonText}>Refresh Connection Status</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  statusLabel: {
    fontSize: 14,
    color: '#666',
    marginRight: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginBottom: 15,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
  },
  description: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 15,
    lineHeight: 18,
  },
  refreshButton: {
    backgroundColor: '#2196F3',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
