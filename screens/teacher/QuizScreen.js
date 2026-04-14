// QuizScreen.js
import { useState, useEffect, useRef } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  ActivityIndicator, Animated, Dimensions, StatusBar, Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { auth, db } from "../../firebase";
import {
  doc, getDoc, addDoc, collection, serverTimestamp, query, where, getDocs,
} from "firebase/firestore";
import offlineContentService from "../../services/offlineContentService";
import { checkConnectivity, getDatabaseMode } from "../../config/database";
import mysqlService from "../../services/mysqlService";

const { width } = Dimensions.get("window");
const OPTION_LABELS = ["A", "B", "C", "D"];

export default function QuizScreen({ route, navigation }) {
  const { lessonTitle } = route.params;

  const [questions, setQuestions] = useState([]);
  const [loadingQuiz, setLoadingQuiz] = useState(true);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null); // 'synced' | 'offline'

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const resultScale = useRef(new Animated.Value(0.7)).current;

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const q = query(collection(db, "quizzes"), where("title", "==", lessonTitle));
        const snap = await getDocs(q);
        if (!snap.empty) setQuestions(snap.docs[0].data().questions || []);
        else setQuestions([]);
      } catch (err) {
        console.log("Error loading quiz:", err);
        setQuestions([]);
      } finally {
        setLoadingQuiz(false);
      }
    };
    fetchQuiz();
  }, [lessonTitle]);

  // Animate question card in
  useEffect(() => {
    fadeAnim.setValue(0);
    slideAnim.setValue(30);
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [questionIndex]);

  // Animate progress bar
  useEffect(() => {
    if (questions.length === 0) return;
    const target = (questionIndex + 1) / questions.length;
    Animated.timing(progressAnim, { toValue: target, duration: 400, useNativeDriver: false }).start();
  }, [questionIndex, questions.length]);

  // Animate result screen
  useEffect(() => {
    if (showResult) {
      Animated.spring(resultScale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    }
  }, [showResult]);

  const question = questions[questionIndex];
  const percent = questions.length ? Math.round((score / questions.length) * 100) : 0;

  const getGrade = () => {
    if (percent >= 90) return { label: "Excellent!", color: "#22c55e", icon: "trophy" };
    if (percent >= 75) return { label: "Great Job!", color: "#3b82f6", icon: "ribbon" };
    if (percent >= 50) return { label: "Good Effort!", color: "#f59e0b", icon: "thumbs-up" };
    return { label: "Keep Practicing", color: "#ef4444", icon: "refresh-circle" };
  };

  const saveQuizResult = async (finalScore) => {
    try {
      const user = auth.currentUser;
      if (!user) return { success: false };
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const userData = userSnap.data();
      const pct = Math.round((finalScore / questions.length) * 100);
      const dbMode = await getDatabaseMode();
      const isOnline = await checkConnectivity();

      if (dbMode === "mysql") {
        try {
          await mysqlService.submitQuizByLesson(user.uid, lessonTitle, {}, pct);
          return { success: true, synced: true };
        } catch { return { success: false }; }
      }

      const quizData = {
        studentName: userData?.name || "Student",
        studentId: userData?.studentId || user.uid,
        uid: user.uid, // always the Firebase auth UID for security rules
        section: userData?.section || "N/A",
        lessonTitle,
        score: finalScore,
        total: questions.length,
        percentage: pct,
        timestamp: new Date().toISOString(),
      };

      if (isOnline) {
        try {
          await addDoc(collection(db, "progress"), { ...quizData, timestamp: serverTimestamp() });
          return { success: true, synced: true };
        } catch {
          await offlineContentService.submitQuiz(user.uid, lessonTitle, { quizData }, finalScore);
          return { success: true, synced: false };
        }
      } else {
        await offlineContentService.submitQuiz(user.uid, lessonTitle, { quizData }, finalScore);
        return { success: true, synced: false };
      }
    } catch (error) {
      console.log("Error saving result:", error);
      return { success: false };
    }
  };

  const handleAnswer = (index) => {
    if (answered) return;
    setSelectedAnswer(index);
    setAnswered(true);
    const correct = index === question.answer;
    const newScore = correct ? score + 1 : score;
    if (correct) setScore(newScore);

    setTimeout(() => {
      if (questionIndex + 1 < questions.length) {
        setQuestionIndex((i) => i + 1);
        setSelectedAnswer(null);
        setAnswered(false);
      } else {
        // Last question — show result
        handleFinish(newScore);
      }
    }, 900);
  };

  const handleFinish = async (finalScore) => {
    setSubmitting(true);
    const result = await saveQuizResult(finalScore);
    setSubmitting(false);
    if (result.success) {
      setSyncStatus(result.synced ? "synced" : "offline");
    } else {
      Alert.alert("Error", "Failed to save quiz result. Please try again.");
    }
    setShowResult(true);
  };

  const getOptionStyle = (i) => {
    if (selectedAnswer === i) return [styles.option, styles.optionSelected];
    return styles.option;
  };

  const getOptionLabelStyle = (i) => {
    if (selectedAnswer === i) return [styles.optionLabel, styles.optionLabelSelected];
    return styles.optionLabel;
  };

  // ── Loading ──
  if (loadingQuiz) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading quiz...</Text>
      </View>
    );
  }

  // ── No quiz ──
  if (questions.length === 0) {
    return (
      <LinearGradient colors={["#6366f1", "#8b5cf6"]} style={styles.centered}>
        <StatusBar barStyle="light-content" />
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backAbsolute}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Ionicons name="help-circle-outline" size={72} color="rgba(255,255,255,0.5)" />
        <Text style={styles.noQuizTitle}>No Quiz Yet</Text>
        <Text style={styles.noQuizSub}>The admin hasn't created a quiz for "{lessonTitle}".</Text>
        <TouchableOpacity style={styles.goBackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.goBackBtnText}>Go Back</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  // ── Result Screen ──
  if (showResult) {
    const grade = getGrade();
    return (
      <LinearGradient colors={["#1e1b4b", "#312e81"]} style={styles.resultContainer}>
        <StatusBar barStyle="light-content" />
        <Animated.View style={[styles.resultCard, { transform: [{ scale: resultScale }] }]}>

          {/* Circular progress */}
          <View style={styles.circleWrapper}>
            <View style={[styles.circleTrack, { borderColor: "#e5e7eb" }]}>
              <View style={[styles.circleTrack, { borderColor: grade.color, position: "absolute" }]} />
            </View>
            <View style={styles.circleCenter}>
              <Text style={[styles.circlePercent, { color: grade.color }]}>{percent}%</Text>
              <Text style={styles.circleLabel}>Score</Text>
            </View>
          </View>

          <Text style={styles.resultGrade}>{grade.label}</Text>
          <Text style={styles.resultLesson}>{lessonTitle}</Text>

          {/* Stats row */}
          <View style={styles.resultScoreRow}>
            <View style={styles.resultScoreBox}>
              <Text style={styles.resultScoreNum}>{questions.length}</Text>
              <Text style={styles.resultScoreLabel}>Total</Text>
            </View>
            <View style={[styles.resultScoreBox, { borderLeftWidth: 1, borderLeftColor: "#e5e7eb" }]}>
              <Text style={[styles.resultScoreNum, { color: "#22c55e" }]}>{score}</Text>
              <Text style={styles.resultScoreLabel}>Correct</Text>
            </View>
            <View style={[styles.resultScoreBox, { borderLeftWidth: 1, borderLeftColor: "#e5e7eb" }]}>
              <Text style={[styles.resultScoreNum, { color: "#ef4444" }]}>{questions.length - score}</Text>
              <Text style={styles.resultScoreLabel}>Wrong</Text>
            </View>
          </View>

          {syncStatus && (
            <View style={[styles.syncBadge, { backgroundColor: syncStatus === "synced" ? "#dcfce7" : "#fef9c3" }]}>
              <Ionicons
                name={syncStatus === "synced" ? "cloud-done-outline" : "cloud-offline-outline"}
                size={16}
                color={syncStatus === "synced" ? "#16a34a" : "#ca8a04"}
              />
              <Text style={[styles.syncText, { color: syncStatus === "synced" ? "#16a34a" : "#ca8a04" }]}>
                {syncStatus === "synced" ? "Score synced with teacher" : "Saved locally — will sync when online"}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: grade.color }]}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    );
  }

  // ── Quiz ──
  return (
    <LinearGradient colors={["#1e1b4b", "#312e81"]} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.quizScroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>{lessonTitle}</Text>
          <View style={{ width: 38 }} />
        </View>

        {/* Progress */}
        <View style={styles.progressRow}>
          <Text style={styles.progressLabel}>Question {questionIndex + 1} of {questions.length}</Text>
          <Text style={styles.progressLabel}>{Math.round(((questionIndex + 1) / questions.length) * 100)}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[styles.progressFill, {
              width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
            }]}
          />
        </View>

        {/* Question Card */}
        <Animated.View style={[styles.questionCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          <View style={styles.questionNumBadge}>
            <Text style={styles.questionNumText}>Q{questionIndex + 1}</Text>
          </View>
          <Text style={styles.questionText}>{question.question}</Text>
        </Animated.View>

        {/* Options */}
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {question.options.map((option, i) => (
            <TouchableOpacity
              key={i}
              style={getOptionStyle(i)}
              onPress={() => handleAnswer(i)}
              disabled={answered}
              activeOpacity={0.85}
            >
              <View style={getOptionLabelStyle(i)}>
                <Text style={styles.optionLabelText}>{OPTION_LABELS[i]}</Text>
              </View>
              <Text style={styles.optionText}>{option}</Text>
            </TouchableOpacity>
          ))}
        </Animated.View>

        {submitting && (
          <View style={styles.submittingRow}>
            <ActivityIndicator size="small" color="#a5b4fc" />
            <Text style={styles.submittingText}>Saving your result...</Text>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center", padding: 30 },
  loadingText: { marginTop: 12, color: "#6366f1", fontSize: 15 },

  // No quiz
  backAbsolute: { position: "absolute", top: 50, left: 20, padding: 8 },
  noQuizTitle: { fontSize: 22, fontWeight: "bold", color: "#fff", marginTop: 16 },
  noQuizSub: { color: "rgba(255,255,255,0.7)", textAlign: "center", marginTop: 8, fontSize: 14, paddingHorizontal: 20 },
  goBackBtn: { marginTop: 28, backgroundColor: "#fff", paddingVertical: 12, paddingHorizontal: 32, borderRadius: 24 },
  goBackBtnText: { color: "#6366f1", fontWeight: "bold", fontSize: 15 },

  // Quiz layout
  quizScroll: { paddingHorizontal: 20, paddingTop: 55, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 24, gap: 10 },
  backBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)", justifyContent: "center", alignItems: "center",
  },
  headerTitle: { flex: 1, color: "#fff", fontSize: 16, fontWeight: "700" },

  // Progress
  progressRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
  progressTrack: {
    height: 6, backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 10, overflow: "hidden", marginBottom: 24,
  },
  progressFill: { height: "100%", backgroundColor: "#a5b4fc", borderRadius: 10 },

  // Question card
  questionCard: {
    backgroundColor: "#fff", borderRadius: 20, padding: 22, marginBottom: 20,
    shadowColor: "#000", shadowOpacity: 0.15, shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 6,
  },
  questionNumBadge: {
    alignSelf: "flex-start", backgroundColor: "#ede9fe",
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginBottom: 12,
  },
  questionNumText: { color: "#6366f1", fontWeight: "700", fontSize: 12 },
  questionText: { fontSize: 17, fontWeight: "700", color: "#1e1b4b", lineHeight: 26 },

  // Options
  option: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 2, borderColor: "transparent",
    shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 3 }, shadowRadius: 6, elevation: 3,
  },
  optionSelected: { borderColor: "#6366f1", backgroundColor: "#eef2ff" },
  optionLabel: {
    width: 34, height: 34, borderRadius: 10,
    backgroundColor: "#ede9fe", justifyContent: "center", alignItems: "center",
  },
  optionLabelSelected: { backgroundColor: "#6366f1" },
  optionLabelText: { fontWeight: "800", fontSize: 13, color: "#6366f1" },
  optionText: { flex: 1, fontSize: 15, color: "#1e1b4b", fontWeight: "500" },

  submittingRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 10 },
  submittingText: { color: "#a5b4fc", fontSize: 14 },

  // Result screen
  resultContainer: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  resultCard: {
    backgroundColor: "#fff", borderRadius: 28, padding: 28, width: "100%",
    alignItems: "center", shadowColor: "#000", shadowOpacity: 0.2, shadowOffset: { width: 0, height: 10 }, shadowRadius: 20, elevation: 10,
  },
  circleWrapper: { width: 130, height: 130, marginBottom: 20, justifyContent: "center", alignItems: "center" },
  circleTrack: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 10, justifyContent: "center", alignItems: "center",
  },
  circleCenter: { position: "absolute", alignItems: "center" },
  circlePercent: { fontSize: 30, fontWeight: "800" },
  circleLabel: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  resultGrade: { fontSize: 24, fontWeight: "800", color: "#1e1b4b", marginBottom: 4 },
  resultLesson: { fontSize: 13, color: "#6b7280", marginBottom: 24, textAlign: "center" },
  resultScoreRow: { flexDirection: "row", width: "100%", marginBottom: 20 },
  resultScoreBox: { flex: 1, alignItems: "center", paddingVertical: 12 },
  resultScoreNum: { fontSize: 28, fontWeight: "800", color: "#1e1b4b" },
  resultScoreLabel: { fontSize: 12, color: "#9ca3af", marginTop: 2 },
  syncBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginBottom: 20,
  },
  syncText: { fontSize: 12, fontWeight: "600" },
  doneBtn: { width: "100%", paddingVertical: 15, borderRadius: 16, alignItems: "center" },
  doneBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
