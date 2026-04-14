// examples/StudentOfflineExample.js
// Example of how to use offline content service in student screens

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { Video } from 'expo-av';
import offlineContentService from '../services/offlineContentService';
import OfflineContentManager from '../components/OfflineContentManager';

// ==================== EXAMPLE 1: Student Dashboard with Offline Support ====================
export function StudentDashboardExample() {
  const [lessons, setLessons] = useState([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [showOfflineManager, setShowOfflineManager] = useState(false);

  useEffect(() => {
    loadLessons();
    loadSyncStatus();
  }, []);

  const loadLessons = async () => {
    try {
      // This automatically uses cache if offline, or fetches from server if online
      const data = await offlineContentService.getLessons();
      setLessons(data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load lessons');
    }
  };

  const loadSyncStatus = async () => {
    const count = await offlineContentService.getPendingSyncCount();
    setPendingSyncCount(count);
  };

  if (showOfflineManager) {
    return <OfflineContentManager />;
  }

  return (
    <View style={styles.container}>
      {/* Sync Status Banner */}
      {pendingSyncCount > 0 && (
        <View style={styles.syncBanner}>
          <Text style={styles.syncBannerText}>
            ⚠️ {pendingSyncCount} quiz{pendingSyncCount > 1 ? 'zes' : ''} pending sync
          </Text>
          <TouchableOpacity onPress={() => setShowOfflineManager(true)}>
            <Text style={styles.syncBannerButton}>Sync Now</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Offline Content Manager Button */}
      <TouchableOpacity
        style={styles.offlineButton}
        onPress={() => setShowOfflineManager(true)}
      >
        <Text style={styles.offlineButtonText}>📥 Manage Offline Content</Text>
      </TouchableOpacity>

      {/* Lessons List */}
      <ScrollView>
        {lessons.map((lesson) => (
          <LessonCard key={lesson.id} lesson={lesson} />
        ))}
      </ScrollView>
    </View>
  );
}

// ==================== EXAMPLE 2: Lesson Screen with Offline Media ====================
export function LessonScreenExample({ route }) {
  const { lessonId } = route.params;
  const [lesson, setLesson] = useState(null);
  const [localImagePath, setLocalImagePath] = useState(null);
  const [localVideoPath, setLocalVideoPath] = useState(null);

  useEffect(() => {
    loadLesson();
  }, [lessonId]);

  const loadLesson = async () => {
    try {
      // Get lesson data
      const lessons = await offlineContentService.getLessons();
      const lessonData = lessons.find(l => l.id === lessonId);
      setLesson(lessonData);

      // Get local media paths (if downloaded)
      const imagePath = await offlineContentService.getImagePath(`lesson_${lessonId}`);
      const videoPath = await offlineContentService.getVideoPath(`lesson_${lessonId}`);

      setLocalImagePath(imagePath);
      setLocalVideoPath(videoPath);
    } catch (error) {
      Alert.alert('Error', 'Failed to load lesson');
    }
  };

  if (!lesson) {
    return <Text>Loading...</Text>;
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{lesson.title}</Text>

      {/* Display image - use local path if available, otherwise use URL */}
      {(localImagePath || lesson.imageUrl || lesson.image_url) && (
        <Image
          source={{ uri: localImagePath || lesson.imageUrl || lesson.image_url }}
          style={styles.image}
        />
      )}

      <Text style={styles.description}>{lesson.description}</Text>
      <Text style={styles.content}>{lesson.content}</Text>

      {/* Display video - use local path if available, otherwise use URL */}
      {(localVideoPath || lesson.videoUrl || lesson.video_url) && (
        <Video
          source={{ uri: localVideoPath || lesson.videoUrl || lesson.video_url }}
          style={styles.video}
          useNativeControls
          resizeMode="contain"
        />
      )}
    </ScrollView>
  );
}

// ==================== EXAMPLE 3: Quiz Screen with Offline Submission ====================
export function QuizScreenExample({ route }) {
  const { quizId, userId } = route.params;
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadQuiz();
  }, [quizId]);

  const loadQuiz = async () => {
    try {
      // Get quiz data (works offline)
      const quizzes = await offlineContentService.getQuizzes();
      const quizData = quizzes.find(q => q.id === quizId);
      setQuiz(quizData);
    } catch (error) {
      Alert.alert('Error', 'Failed to load quiz');
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      // Calculate score
      const score = calculateScore(quiz, answers);

      // Submit quiz (saves locally if offline, syncs when online)
      await offlineContentService.submitQuiz(userId, quizId, answers, score);

      Alert.alert(
        'Quiz Submitted',
        `Your score: ${score}%\n\n${
          await checkConnectivity()
            ? 'Score synced with teacher'
            : 'Score saved locally. Will sync when online.'
        }`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to submit quiz');
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateScore = (quiz, answers) => {
    // Your score calculation logic
    let correct = 0;
    const questions = quiz.questions || [];

    questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correct++;
      }
    });

    return Math.round((correct / questions.length) * 100);
  };

  if (!quiz) {
    return <Text>Loading...</Text>;
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{quiz.title}</Text>
      <Text style={styles.description}>{quiz.description}</Text>

      {/* Render quiz questions */}
      {quiz.questions?.map((question, index) => (
        <View key={index} style={styles.questionContainer}>
          <Text style={styles.questionText}>
            {index + 1}. {question.text}
          </Text>
          {question.options?.map((option, optIndex) => (
            <TouchableOpacity
              key={optIndex}
              style={[
                styles.optionButton,
                answers[index] === optIndex && styles.selectedOption,
              ]}
              onPress={() => setAnswers({ ...answers, [index]: optIndex })}
            >
              <Text style={styles.optionText}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <TouchableOpacity
        style={styles.submitButton}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        <Text style={styles.submitButtonText}>
          {isSubmitting ? 'Submitting...' : 'Submit Quiz'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

// ==================== EXAMPLE 4: Settings Screen with Offline Manager ====================
export function SettingsScreenExample() {
  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>Settings</Text>

      {/* Other settings... */}

      {/* Offline Content Manager */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Offline Content</Text>
        <OfflineContentManager />
      </View>
    </ScrollView>
  );
}

// ==================== Helper Component ====================
function LessonCard({ lesson }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{lesson.title}</Text>
      <Text style={styles.cardDescription}>{lesson.description}</Text>
    </View>
  );
}

// ==================== Styles ====================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  syncBanner: {
    backgroundColor: '#FFF3CD',
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  syncBannerText: {
    color: '#856404',
    fontSize: 14,
  },
  syncBannerButton: {
    color: '#0066CC',
    fontWeight: 'bold',
  },
  offlineButton: {
    backgroundColor: '#2196F3',
    padding: 15,
    margin: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  offlineButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 15,
  },
  description: {
    fontSize: 16,
    color: '#666',
    padding: 15,
  },
  content: {
    fontSize: 14,
    padding: 15,
    lineHeight: 22,
  },
  image: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  video: {
    width: '100%',
    height: 250,
    marginVertical: 15,
  },
  card: {
    backgroundColor: '#fff',
    padding: 15,
    margin: 10,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
  },
  questionContainer: {
    backgroundColor: '#fff',
    padding: 15,
    margin: 10,
    borderRadius: 8,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  optionButton: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 6,
    marginBottom: 8,
  },
  selectedOption: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
  },
  optionText: {
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    margin: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    padding: 15,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    padding: 15,
  },
});

// ==================== HOW TO INTEGRATE ====================
/*

1. In StudentDashboard.js:
   - Import: import offlineContentService from '../services/offlineContentService';
   - Use: const lessons = await offlineContentService.getLessons();
   - Add: <OfflineContentManager /> component

2. In LessonScreen.js:
   - Get local media: const imagePath = await offlineContentService.getImagePath(`lesson_${id}`);
   - Use local path if available: <Image source={{ uri: imagePath || lesson.imageUrl }} />

3. In QuizScreen.js:
   - Submit quiz: await offlineContentService.submitQuiz(userId, quizId, answers, score);
   - This automatically handles offline/online submission

4. In App.js (already done):
   - Auto-sync service starts automatically
   - Syncs pending data when internet is available

5. Add to Settings/Profile screen:
   - <OfflineContentManager /> - Let students manage downloads and sync

*/
