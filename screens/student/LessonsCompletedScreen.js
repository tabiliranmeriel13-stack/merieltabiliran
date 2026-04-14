// screens/student/LessonsCompletedScreen.js
import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { auth, db } from "../../firebase";
import { collection, onSnapshot, query, where } from "firebase/firestore";

export default function LessonsCompletedScreen({ navigation }) {
  const [lessons, setLessons] = useState([]);
  const [completedTitles, setCompletedTitles] = useState(new Set());
  const [quizTakenTitles, setQuizTakenTitles] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // Load all lessons from Firestore
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "lessons"), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => {
        if (a.course < b.course) return -1;
        if (a.course > b.course) return 1;
        return (a.order ?? 0) - (b.order ?? 0);
      });
      setLessons(list);
    }, () => {});
    return () => unsub();
  }, []);

  // Load this student's completed lessons
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) { setLoading(false); return; }

    const unsub = onSnapshot(collection(db, "lessonProgress"), (snap) => {
      const titles = new Set();
      snap.forEach((d) => {
        const data = d.data();
        if (data.studentId === uid && data.completed) titles.add(data.lessonTitle);
      });
      setCompletedTitles(titles);
      setLoading(false);
    }, () => setLoading(false));

    return () => unsub();
  }, []);

  // Load this student's quiz attempts
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    // QuizScreen saves studentId as userData.studentId (custom ID) OR uid as fallback
    // We listen to both by querying uid field directly
    const unsubByUid = onSnapshot(
      query(collection(db, "progress"), where("uid", "==", uid)),
      (snap) => {
        const titles = new Set();
        snap.forEach((d) => titles.add(d.data().lessonTitle));
        setQuizTakenTitles(titles);
      },
      () => {}
    );
    return () => unsubByUid();
  }, []);

  const completedLessons = lessons.filter((l) => completedTitles.has(l.title));
  const pendingLessons = lessons.filter((l) => !completedTitles.has(l.title));
  const total = lessons.length;
  const completedCount = completedLessons.length;

  const renderLesson = (lesson, isDone) => {
    const colors = lesson.colors?.length === 2 ? lesson.colors : ["#e0e7ff", "#c7d2fe"];
    const icon = lesson.icon || "book-outline";
    const iconColor = lesson.iconColor || "#6366f1";
    const quizDone = quizTakenTitles.has(lesson.title);

    return (
      <View key={lesson.id} style={styles.cardShadow}>
        <LinearGradient colors={colors} start={[0, 0]} end={[1, 1]} style={styles.card}>
          <View style={styles.cardLeft}>
            <View style={styles.iconCircle}>
              <Ionicons name={icon} size={26} color={iconColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.courseTag}>{lesson.course}</Text>
              <Text style={styles.cardTitle}>{lesson.title}</Text>
              <Text style={styles.cardSubtitle}>{lesson.subtitle || ""}</Text>
              {/* Quiz badge */}
              <View style={styles.quizBadge(quizDone)}>
                <Ionicons
                  name={quizDone ? "checkmark-circle" : "help-circle-outline"}
                  size={12}
                  color={quizDone ? "#16a34a" : "#9ca3af"}
                />
                <Text style={styles.quizBadgeText(quizDone)}>
                  {quizDone ? "Quiz done" : "Quiz pending"}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.statusBadge(isDone)}>
            <Ionicons
              name={isDone ? "checkmark-circle" : "time-outline"}
              size={16}
              color={isDone ? "#16a34a" : "#9ca3af"}
            />
            <Text style={styles.statusText(isDone)}>{isDone ? "Done" : "Pending"}</Text>
          </View>
        </LinearGradient>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Lessons Completed</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#16a34a" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Summary */}
          <View style={styles.summaryRow}>
            <View style={[styles.summaryBox, { backgroundColor: "#dcfce7" }]}>
              <Text style={[styles.summaryNum, { color: "#16a34a" }]}>{completedCount}</Text>
              <Text style={styles.summaryLabel}>Completed</Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: "#f3f4f6" }]}>
              <Text style={[styles.summaryNum, { color: "#6b7280" }]}>{pendingLessons.length}</Text>
              <Text style={styles.summaryLabel}>Remaining</Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: "#ede9fe" }]}>
              <Text style={[styles.summaryNum, { color: "#6366f1" }]}>{total}</Text>
              <Text style={styles.summaryLabel}>Total</Text>
            </View>
          </View>

          {/* Progress bar */}
          {total > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressLabelRow}>
                <Text style={styles.progressLabel}>Overall Progress</Text>
                <Text style={styles.progressCount}>{completedCount}/{total}</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${(completedCount / total) * 100}%` }]} />
              </View>
            </View>
          )}

          {completedLessons.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Completed ({completedLessons.length})</Text>
              {completedLessons.map((l) => renderLesson(l, true))}
            </>
          )}

          {pendingLessons.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Remaining ({pendingLessons.length})</Text>
              {pendingLessons.map((l) => renderLesson(l, false))}
            </>
          )}

          {total === 0 && (
            <View style={styles.emptyContainer}>
              <Ionicons name="layers-outline" size={60} color="#d1d5db" />
              <Text style={styles.emptyText}>No lessons available yet.</Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4F7FB", paddingTop: Platform.OS === "android" ? 25 : 0 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 14, backgroundColor: "#fff",
    borderBottomWidth: 1, borderBottomColor: "#E5E7EB",
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "#f3f4f6", justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1e1b4b" },
  scroll: { padding: 20, paddingBottom: 40 },
  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  summaryBox: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  summaryNum: { fontSize: 26, fontWeight: "800" },
  summaryLabel: { fontSize: 11, color: "#6b7280", marginTop: 2 },
  progressContainer: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    marginBottom: 20, elevation: 2,
    shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6,
  },
  progressLabelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { fontSize: 13, fontWeight: "600", color: "#333" },
  progressCount: { fontSize: 13, fontWeight: "700", color: "#16a34a" },
  progressTrack: { height: 10, backgroundColor: "#e5e7eb", borderRadius: 10, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#16a34a", borderRadius: 10 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: "#374151", marginBottom: 10, marginTop: 4 },
  cardShadow: {
    marginBottom: 12, borderRadius: 20,
    shadowColor: "#000", shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12, shadowRadius: 8, elevation: 5,
  },
  card: {
    flexDirection: "row", borderRadius: 20,
    padding: 14, alignItems: "center", justifyContent: "space-between",
  },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  iconCircle: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: "#fff", justifyContent: "center", alignItems: "center",
  },
  courseTag: { fontSize: 10, fontWeight: "700", color: "#6b7280", textTransform: "uppercase", marginBottom: 2 },
  cardTitle: { fontWeight: "bold", fontSize: 14, color: "#1e1b4b" },
  cardSubtitle: { color: "#555", fontSize: 11, marginTop: 2 },
  quizBadge: (done) => ({
    flexDirection: "row", alignItems: "center", gap: 3,
    marginTop: 5, alignSelf: "flex-start",
    backgroundColor: done ? "#dcfce7" : "#f3f4f6",
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 10,
  }),
  quizBadgeText: (done) => ({
    fontSize: 10, fontWeight: "600",
    color: done ? "#16a34a" : "#9ca3af",
  }),
  statusBadge: (done) => ({
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: done ? "#dcfce7" : "#f3f4f6",
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
  }),
  statusText: (done) => ({
    fontSize: 12, fontWeight: "700",
    color: done ? "#16a34a" : "#9ca3af",
  }),
  emptyContainer: { alignItems: "center", marginTop: 60, gap: 8 },
  emptyText: { fontSize: 15, color: "#9ca3af" },
});
