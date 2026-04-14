// config/database.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// Database mode configuration
export const DB_MODE = {
  FIREBASE: 'firebase',
  MYSQL: 'mysql',
  AUTO: 'auto' // Automatically switch based on connectivity
};

// XAMPP MySQL Configuration
export const MYSQL_CONFIG = {
  host: 'localhost', // or your computer's IP address for mobile testing
  port: 3306,
  database: 'pathfit_db',
  user: 'root',
  password: '', // Default XAMPP password is empty
};

// Get current database mode
export const getDatabaseMode = async () => {
  try {
    const savedMode = await AsyncStorage.getItem('db_mode');
    if (savedMode) return savedMode;
    
    // Default to AUTO mode
    return DB_MODE.AUTO;
  } catch (error) {
    console.error('Error getting database mode:', error);
    return DB_MODE.AUTO;
  }
};

// Set database mode
export const setDatabaseMode = async (mode) => {
  try {
    await AsyncStorage.setItem('db_mode', mode);
    return true;
  } catch (error) {
    console.error('Error setting database mode:', error);
    return false;
  }
};

// Check if online
export const checkConnectivity = async () => {
  const state = await NetInfo.fetch();
  return state.isConnected && state.isInternetReachable;
};

// Determine which database to use
export const getActiveDatabase = async () => {
  const mode = await getDatabaseMode();
  
  if (mode === DB_MODE.FIREBASE) {
    return 'firebase';
  } else if (mode === DB_MODE.MYSQL) {
    return 'mysql';
  } else {
    // AUTO mode - check connectivity
    const isOnline = await checkConnectivity();
    return isOnline ? 'firebase' : 'mysql';
  }
};
