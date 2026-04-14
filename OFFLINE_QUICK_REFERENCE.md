# 📱 Offline System - Quick Reference Card

## 🎯 What It Does

**Students:** Download content once → Use offline → Scores auto-sync
**Teachers:** See all scores automatically, including offline submissions

---

## 🚀 Quick Start (3 Steps)

### 1. Install Dependencies
```bash
npm install
```

### 2. Add to Student Dashboard
```javascript
import OfflineContentManager from '../components/OfflineContentManager';

<OfflineContentManager />
```

### 3. Update Quiz Submission
```javascript
import offlineContentService from '../services/offlineContentService';

await offlineContentService.submitQuiz(userId, quizId, answers, score);
```

**Done!** Auto-sync starts automatically.

---

## 📦 Key Services

### offlineContentService
```javascript
// Download
await offlineContentService.downloadAllLessons(onProgress);
await offlineContentService.downloadAllQuizzes(onProgress);

// Get data (auto uses cache if offline)
const lessons = await offlineContentService.getLessons();
const quizzes = await offlineContentService.getQuizzes();

// Get local media
const imagePath = await offlineContentService.getImagePath('lesson_1');
const videoPath = await offlineContentService.getVideoPath('lesson_1');

// Submit quiz (saves locally if offline)
await offlineContentService.submitQuiz(userId, quizId, answers, score);

// Sync
await offlineContentService.syncPendingData(onProgress);

// Status
const count = await offlineContentService.getPendingSyncCount();
const size = await offlineContentService.getCacheSize();
```

### autoSyncService
```javascript
// Auto-starts in App.js
autoSyncService.start();
autoSyncService.stop();

// Manual control
await autoSyncService.syncNow();
autoSyncService.enable();
autoSyncService.disable();
```

---

## 💻 Code Snippets

### Student Dashboard
```javascript
import offlineContentService from '../services/offlineContentService';
import OfflineContentManager from '../components/OfflineContentManager';

const [pendingSyncCount, setPendingSyncCount] = useState(0);

useEffect(() => {
  const count = await offlineContentService.getPendingSyncCount();
  setPendingSyncCount(count);
}, []);

return (
  <View>
    {pendingSyncCount > 0 && (
      <Text>⚠️ {pendingSyncCount} quiz(zes) pending sync</Text>
    )}
    <OfflineContentManager />
  </View>
);
```

### Lesson Screen
```javascript
const [localImagePath, setLocalImagePath] = useState(null);
const [localVideoPath, setLocalVideoPath] = useState(null);

useEffect(() => {
  const imagePath = await offlineContentService.getImagePath(`lesson_${id}`);
  const videoPath = await offlineContentService.getVideoPath(`lesson_${id}`);
  setLocalImagePath(imagePath);
  setLocalVideoPath(videoPath);
}, []);

<Image source={{ uri: localImagePath || lesson.imageUrl }} />
<Video source={{ uri: localVideoPath || lesson.videoUrl }} />
```

### Quiz Screen
```javascript
const handleSubmit = async () => {
  const score = calculateScore(answers);
  
  await offlineContentService.submitQuiz(userId, quizId, answers, score);
  
  const isOnline = await checkConnectivity();
  Alert.alert(
    'Quiz Submitted',
    isOnline ? '✅ Synced' : '📴 Will sync when online'
  );
};
```

---

## 🔄 How It Works

### Download (One Time)
```
Online → Click Download → Content Saved → Ready Offline
```

### Offline Use
```
Offline → View Lessons → Take Quiz → Score Saved Locally
```

### Auto-Sync
```
Online → Auto-Sync → Scores Uploaded → Teacher Sees Scores
```

---

## 📊 Data Storage

### AsyncStorage
- `cached_lessons` - Lesson data
- `cached_quizzes` - Quiz data
- `pending_sync_data` - Scores to sync
- `cached_images` - Image paths
- `cached_videos` - Video paths

### FileSystem
- `/images/lesson_*.jpg` - Lesson images
- `/videos/lesson_*.mp4` - Lesson videos

---

## 🧪 Testing

### Test Offline
1. Download content (online)
2. Turn off WiFi
3. Open app → Should work
4. Take quiz → Should save
5. Turn on WiFi → Should auto-sync

### Test Sync
1. Take quiz offline
2. Check pending count > 0
3. Connect internet
4. Wait 5 seconds
5. Check pending count = 0

---

## 🎨 UI Components

### Sync Banner
```javascript
{pendingSyncCount > 0 && (
  <View style={styles.syncBanner}>
    <Text>⚠️ {pendingSyncCount} pending</Text>
    <Button title="Sync" onPress={handleSync} />
  </View>
)}
```

### Connection Status
```javascript
<View>
  <Ionicons 
    name={isOnline ? 'cloud-done' : 'cloud-offline'} 
    color={isOnline ? 'green' : 'red'}
  />
  <Text>{isOnline ? 'Online' : 'Offline'}</Text>
</View>
```

---

## ⚙️ Configuration

### Sync Interval
```javascript
// services/autoSyncService.js
this.syncInterval = 5 * 60 * 1000; // 5 minutes
```

### Download Progress
```javascript
await offlineContentService.downloadAllLessons((progress) => {
  console.log(`${progress.percentage}% - ${progress.item}`);
});
```

---

## 🐛 Common Issues

| Issue | Solution |
|-------|----------|
| Download fails | Check internet, verify URLs |
| Sync not working | Check internet, try manual sync |
| Videos not playing | Ensure downloaded, check format |
| Scores not showing | Check sync completed, verify server |

---

## 📚 Documentation

- **[OFFLINE_SYSTEM_GUIDE.md](OFFLINE_SYSTEM_GUIDE.md)** - Complete guide
- **[OFFLINE_INTEGRATION_COMPLETE.md](OFFLINE_INTEGRATION_COMPLETE.md)** - Integration steps
- **[examples/StudentOfflineExample.js](examples/StudentOfflineExample.js)** - Code examples

---

## ✅ Checklist

- [ ] Run `npm install`
- [ ] Add `<OfflineContentManager />` to dashboard
- [ ] Update lesson screens for local media
- [ ] Update quiz screens for offline submission
- [ ] Test download
- [ ] Test offline access
- [ ] Test auto-sync
- [ ] Test manual sync

---

## 🎉 Benefits

**Students:**
- ✅ Learn offline
- ✅ Auto-sync scores
- ✅ Save data

**Teachers:**
- ✅ See all scores
- ✅ Real-time updates
- ✅ No manual work

---

## 📞 Quick Help

**Need help?** Check:
1. [OFFLINE_SYSTEM_GUIDE.md](OFFLINE_SYSTEM_GUIDE.md) - Detailed guide
2. [examples/StudentOfflineExample.js](examples/StudentOfflineExample.js) - Code examples
3. Service files for inline documentation

---

**Ready to go!** 🚀
