# 📱 PathFit Offline System - Complete Guide

## 🎯 Overview

The PathFit offline system allows students to:
1. **Download** lessons, videos, and quizzes for offline access
2. **Take quizzes** offline with scores saved locally
3. **Auto-sync** scores to teachers when internet is available

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────┐
│              Student Device                         │
│                                                     │
│  ┌──────────────────────────────────────────────┐  │
│  │         Student App                          │  │
│  │  • View Lessons                              │  │
│  │  • Watch Videos                              │  │
│  │  • Take Quizzes                              │  │
│  └──────────────┬───────────────────────────────┘  │
│                 │                                   │
│                 ▼                                   │
│  ┌──────────────────────────────────────────────┐  │
│  │    Offline Content Service                   │  │
│  │  • Download Manager                          │  │
│  │  • Cache Manager                             │  │
│  │  • Sync Queue                                │  │
│  └──────────────┬───────────────────────────────┘  │
│                 │                                   │
│                 ▼                                   │
│  ┌──────────────────────────────────────────────┐  │
│  │    Local Storage                             │  │
│  │  • AsyncStorage (JSON data)                  │  │
│  │  • FileSystem (Videos/Images)                │  │
│  │  • Pending Sync Queue                        │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
└─────────────────────────────────────────────────────┘
                        │
                        │ When Online
                        ▼
┌─────────────────────────────────────────────────────┐
│              Server (XAMPP/Firebase)                │
│                                                     │
│  ┌──────────────────────────────────────────────┐  │
│  │    Database Service                          │  │
│  │  • Receive Quiz Scores                       │  │
│  │  • Update Student Progress                   │  │
│  │  • Sync to Teacher Dashboard                 │  │
│  └──────────────────────────────────────────────┘  │
│                                                     │
└─────────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────┐
│              Teacher Dashboard                      │
│  • View Student Scores                              │
│  • Track Progress                                   │
│  • Monitor Completion                               │
└─────────────────────────────────────────────────────┘
```

## 📦 Components Created

### 1. **offlineContentService.js**
Main service for offline content management

**Features:**
- Download lessons, quizzes, videos, images
- Cache management
- Offline quiz submission
- Sync queue management
- Auto-sync when online

**Key Methods:**
```javascript
// Download content
await offlineContentService.downloadAllLessons(onProgress);
await offlineContentService.downloadAllQuizzes(onProgress);

// Get content (auto uses cache if offline)
const lessons = await offlineContentService.getLessons();
const quizzes = await offlineContentService.getQuizzes();

// Get local media paths
const imagePath = await offlineContentService.getImagePath('lesson_1');
const videoPath = await offlineContentService.getVideoPath('lesson_1');

// Submit quiz (saves locally if offline)
await offlineContentService.submitQuiz(userId, quizId, answers, score);

// Sync pending data
await offlineContentService.syncPendingData(onProgress);

// Cache management
await offlineContentService.clearCache();
const size = await offlineContentService.getCacheSize();
```

### 2. **autoSyncService.js**
Background service for automatic synchronization

**Features:**
- Monitors network connectivity
- Auto-syncs when internet is available
- Prevents duplicate syncs
- Configurable sync interval

**Usage:**
```javascript
// Start auto-sync (done in App.js)
autoSyncService.start();

// Stop auto-sync
autoSyncService.stop();

// Force sync now
await autoSyncService.syncNow();

// Enable/disable
autoSyncService.enable();
autoSyncService.disable();
```

### 3. **OfflineContentManager.js**
UI component for managing offline content

**Features:**
- Download all content button
- Sync now button
- Cache size display
- Pending sync count
- Last sync time
- Clear cache option

**Usage:**
```javascript
import OfflineContentManager from '../components/OfflineContentManager';

// In your settings or dashboard screen
<OfflineContentManager />
```

## 🚀 Implementation Guide

### Step 1: Update package.json

Add required dependencies:
```json
{
  "dependencies": {
    "expo-file-system": "~17.0.1",
    "expo-av": "~14.0.7"
  }
}
```

Install:
```bash
npm install
```

### Step 2: Student Dashboard Integration

```javascript
// screens/StudentDashboard.js
import React, { useState, useEffect } from 'react';
import offlineContentService from '../services/offlineContentService';
import OfflineContentManager from '../components/OfflineContentManager';

export default function StudentDashboard() {
  const [lessons, setLessons] = useState([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    // Automatically uses cache if offline
    const lessonsData = await offlineContentService.getLessons();
    setLessons(lessonsData);

    // Check pending sync
    const count = await offlineContentService.getPendingSyncCount();
    setPendingSyncCount(count);
  };

  return (
    <View>
      {/* Show sync warning if needed */}
      {pendingSyncCount > 0 && (
        <View style={styles.syncWarning}>
          <Text>⚠️ {pendingSyncCount} quiz(zes) pending sync</Text>
        </View>
      )}

      {/* Offline content manager */}
      <OfflineContentManager />

      {/* Display lessons */}
      {lessons.map(lesson => (
        <LessonCard key={lesson.id} lesson={lesson} />
      ))}
    </View>
  );
}
```

### Step 3: Lesson Screen with Offline Media

```javascript
// screens/LessonScreen.js
import React, { useState, useEffect } from 'react';
import { Image } from 'react-native';
import { Video } from 'expo-av';
import offlineContentService from '../services/offlineContentService';

export default function LessonScreen({ route }) {
  const { lessonId } = route.params;
  const [lesson, setLesson] = useState(null);
  const [localImagePath, setLocalImagePath] = useState(null);
  const [localVideoPath, setLocalVideoPath] = useState(null);

  useEffect(() => {
    loadLesson();
  }, []);

  const loadLesson = async () => {
    // Get lesson data
    const lessons = await offlineContentService.getLessons();
    const lessonData = lessons.find(l => l.id === lessonId);
    setLesson(lessonData);

    // Get local media paths (if downloaded)
    const imagePath = await offlineContentService.getImagePath(`lesson_${lessonId}`);
    const videoPath = await offlineContentService.getVideoPath(`lesson_${lessonId}`);

    setLocalImagePath(imagePath);
    setLocalVideoPath(videoPath);
  };

  return (
    <View>
      {/* Use local path if available, otherwise use URL */}
      <Image 
        source={{ uri: localImagePath || lesson?.imageUrl }} 
        style={styles.image}
      />

      <Video
        source={{ uri: localVideoPath || lesson?.videoUrl }}
        style={styles.video}
        useNativeControls
      />
    </View>
  );
}
```

### Step 4: Quiz Screen with Offline Submission

```javascript
// screens/QuizScreen.js
import React, { useState } from 'react';
import offlineContentService from '../services/offlineContentService';
import { checkConnectivity } from '../config/database';

export default function QuizScreen({ route }) {
  const { quizId, userId } = route.params;
  const [answers, setAnswers] = useState({});

  const handleSubmit = async () => {
    // Calculate score
    const score = calculateScore(answers);

    // Submit quiz (saves locally if offline, syncs when online)
    await offlineContentService.submitQuiz(userId, quizId, answers, score);

    const isOnline = await checkConnectivity();

    Alert.alert(
      'Quiz Submitted',
      `Your score: ${score}%\n\n${
        isOnline
          ? '✅ Score synced with teacher'
          : '📴 Score saved locally. Will sync when online.'
      }`
    );
  };

  return (
    <View>
      {/* Quiz questions */}
      <TouchableOpacity onPress={handleSubmit}>
        <Text>Submit Quiz</Text>
      </TouchableOpacity>
    </View>
  );
}
```

## 🔄 How Sync Works

### 1. Student Takes Quiz Offline

```
Student Device (Offline)
  ↓
Quiz Submitted
  ↓
Score Saved to Local Storage
  ↓
Added to Sync Queue
  ↓
Waiting for Internet...
```

### 2. Auto-Sync When Online

```
Internet Connected
  ↓
Auto-Sync Service Detects Connection
  ↓
Checks Sync Queue
  ↓
Uploads Quiz Scores to Server
  ↓
Server Updates Database
  ↓
Teacher Dashboard Shows New Scores
  ↓
Sync Queue Cleared
```

### 3. Manual Sync

```
Student Opens Offline Manager
  ↓
Clicks "Sync Now"
  ↓
All Pending Data Synced
  ↓
Success Notification
```

## 📊 Data Flow

### Download Flow
```
1. Student clicks "Download for Offline"
2. App fetches lessons from server
3. Downloads videos and images
4. Saves to local file system
5. Caches lesson/quiz data in AsyncStorage
6. Ready for offline use
```

### Offline Usage Flow
```
1. Student opens app (no internet)
2. App loads data from cache
3. Videos/images loaded from local files
4. Student takes quiz
5. Score saved to sync queue
6. App shows "pending sync" indicator
```

### Sync Flow
```
1. Internet connection detected
2. Auto-sync service activates
3. Reads sync queue
4. Uploads each quiz score
5. Server processes and stores
6. Teacher dashboard updates
7. Sync queue cleared
8. Student notified
```

## 🎓 Teacher Dashboard Integration

### View Student Scores

Teachers can see all student scores, including those synced from offline submissions:

```javascript
// Teacher dashboard
const students = await databaseService.getAllUsers('student');
const quizResults = await databaseService.getQuizResults();

// Display scores with sync status
students.map(student => {
  const scores = quizResults.filter(r => r.userId === student.id);
  // Show scores in dashboard
});
```

## 🧪 Testing Guide

### Test Offline Download
1. Connect to internet
2. Open app
3. Go to Offline Content Manager
4. Click "Download for Offline"
5. Wait for download to complete
6. Check cache size increases

### Test Offline Quiz
1. Disconnect internet (turn off WiFi)
2. Open app
3. Navigate to a lesson
4. Take a quiz
5. Submit quiz
6. Check "pending sync" count increases

### Test Auto-Sync
1. Keep app open
2. Turn on WiFi
3. Wait 2-5 seconds
4. Check "pending sync" count decreases to 0
5. Verify scores appear in teacher dashboard

### Test Manual Sync
1. Take quiz offline
2. Connect to internet
3. Open Offline Content Manager
4. Click "Sync Now"
5. Verify sync completes successfully

## 📱 User Experience

### For Students

**First Time:**
1. Login to app
2. See "Download for Offline" prompt
3. Click download
4. Wait for content to download
5. Ready to use offline!

**Daily Use:**
1. Open app (works offline)
2. View lessons
3. Watch videos
4. Take quizzes
5. Scores auto-sync when online

**Sync Status:**
- Green indicator: All synced
- Yellow indicator: Pending sync
- Auto-sync happens in background

### For Teachers

**View Scores:**
1. Open teacher dashboard
2. See all student scores
3. Scores from offline submissions appear automatically
4. No difference between online/offline submissions

## 🔧 Configuration

### Sync Interval

Edit `services/autoSyncService.js`:
```javascript
this.syncInterval = 5 * 60 * 1000; // 5 minutes (default)
// Change to:
this.syncInterval = 10 * 60 * 1000; // 10 minutes
```

### Cache Location

Files are stored in:
- Images: `FileSystem.documentDirectory/images/`
- Videos: `FileSystem.documentDirectory/videos/`
- Data: AsyncStorage

### Clear Cache

Students can clear cache from Offline Content Manager to free up space.

## 🐛 Troubleshooting

### Downloads Fail
- Check internet connection
- Verify server URLs are correct
- Check file permissions

### Sync Not Working
- Verify internet connection
- Check auto-sync is enabled
- Try manual sync
- Check server is running

### Videos Not Playing Offline
- Ensure videos were downloaded
- Check local file path exists
- Verify video format is supported

### Scores Not Appearing for Teacher
- Check sync completed successfully
- Verify server received data
- Check database connection

## 📈 Benefits

### For Students
✅ Learn anywhere, anytime
✅ No internet required after download
✅ Automatic score syncing
✅ Seamless experience

### For Teachers
✅ See all student scores
✅ Track progress in real-time
✅ No manual data entry
✅ Automatic updates

### For Institution
✅ Increased accessibility
✅ Better engagement
✅ Reduced connectivity issues
✅ Modern learning experience

## 🎉 Summary

The offline system provides:
- **Complete offline access** to lessons and quizzes
- **Automatic synchronization** of quiz scores
- **Seamless experience** for students
- **Real-time updates** for teachers
- **Reliable operation** regardless of connectivity

Students can learn anywhere, and teachers always have up-to-date information!
