// examples/DatabaseUsageExample.js
// This file shows how to use the unified database service in your screens

import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import databaseService from '../services/databaseService';

export default function DatabaseUsageExample() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Example 1: Register a new user
  const handleRegister = async () => {
    try {
      const user = await databaseService.register(
        email,
        password,
        'student',
        {
          firstName: 'John',
          lastName: 'Doe',
          studentId: '2024001',
          section: 'A'
        }
      );
      
      Alert.alert('Success', 'User registered successfully!');
      console.log('Registered user:', user);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 2: Login
  const handleLogin = async () => {
    try {
      const user = await databaseService.login(email, password);
      Alert.alert('Success', `Welcome ${user.email}!`);
      console.log('Logged in user:', user);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 3: Get current user
  const getCurrentUser = async () => {
    try {
      const user = await databaseService.getCurrentUser();
      if (user) {
        console.log('Current user:', user);
        Alert.alert('Current User', `Email: ${user.email}\nRole: ${user.role}`);
      } else {
        Alert.alert('Info', 'No user logged in');
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 4: Get all lessons
  const getLessons = async () => {
    try {
      const lessons = await databaseService.getLessons();
      console.log('Lessons:', lessons);
      Alert.alert('Lessons', `Found ${lessons.length} lessons`);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 5: Create a new lesson
  const createLesson = async () => {
    try {
      const lesson = await databaseService.createLesson({
        title: 'Introduction to Fitness',
        description: 'Learn the basics of physical fitness',
        content: 'Detailed lesson content here...',
        imageUrl: 'https://example.com/image.jpg',
        duration: 30,
        orderIndex: 1
      });
      
      Alert.alert('Success', 'Lesson created!');
      console.log('Created lesson:', lesson);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 6: Get all students
  const getStudents = async () => {
    try {
      const students = await databaseService.getAllUsers('student');
      console.log('Students:', students);
      Alert.alert('Students', `Found ${students.length} students`);
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 7: Update user profile
  const updateProfile = async (userId) => {
    try {
      await databaseService.updateUser(userId, {
        firstName: 'Jane',
        lastName: 'Smith',
        section: 'B'
      });
      
      Alert.alert('Success', 'Profile updated!');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // Example 8: Logout
  const handleLogout = async () => {
    try {
      await databaseService.logout();
      Alert.alert('Success', 'Logged out successfully');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 20 }}>
        Database Service Examples
      </Text>

      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, padding: 10, marginBottom: 10 }}
      />

      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={{ borderWidth: 1, padding: 10, marginBottom: 20 }}
      />

      <TouchableOpacity onPress={handleRegister} style={styles.button}>
        <Text style={styles.buttonText}>Register</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleLogin} style={styles.button}>
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={getCurrentUser} style={styles.button}>
        <Text style={styles.buttonText}>Get Current User</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={getLessons} style={styles.button}>
        <Text style={styles.buttonText}>Get Lessons</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={createLesson} style={styles.button}>
        <Text style={styles.buttonText}>Create Lesson</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={getStudents} style={styles.button}>
        <Text style={styles.buttonText}>Get Students</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleLogout} style={styles.button}>
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = {
  button: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
};

// HOW TO USE IN YOUR EXISTING SCREENS:
// =====================================

// 1. Import the service
// import databaseService from '../services/databaseService';

// 2. Replace Firebase calls with databaseService calls
// 
// OLD (Firebase):
// import { auth } from '../firebase';
// import { signInWithEmailAndPassword } from 'firebase/auth';
// await signInWithEmailAndPassword(auth, email, password);
//
// NEW (Unified):
// import databaseService from '../services/databaseService';
// await databaseService.login(email, password);

// 3. The service automatically handles switching between Firebase and MySQL
//    based on the configured database mode (Auto/Firebase/MySQL)
