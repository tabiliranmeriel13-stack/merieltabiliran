// screens/teacher/LessonList.js
import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, Platform, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { db, auth } from "../../firebase";
import {
  collection, onSnapshot, query, where,
} from "firebase/firestore";

const { width, height } = Dimensions.get("window");
const scale = width / 375;
const normalize = (size) => Math.round(scale * size);

export default function LessonList({ route, navigation }) {
  const { course, userRole } = route.params;
  const isStudent = userRole === "student";
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [completedTitles, setCompletedTitles] = useState(new Set());

  // Listen to Firestore lessons for this course
  useEffect(() => {
    const q = query(collection(db, "lessons"), where("course", "==", course));
    const unsub = onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setLessons(list);
      setLoading(false);
    });
    return () => unsub();
  }, [course]);

  // Listen to student's completed lessons
  useEffect(() => {
    if (!isStudent) return;
    const uid = auth.currentUser?.uid;
    if (!uid) return;
    const unsub = onSnapshot(
      collection(db, "lessonProgress"),
      (snap) => {
        const titles = new Set();
        snap.forEach((d) => {
          const data = d.data();
          if (data.studentId === uid && data.completed) titles.add(data.lessonTitle);
        });
        setCompletedTitles(titles);
      },
      () => {}
    );
    return () => unsub();
  }, [isStudent]);

  const completedCount = lessons.filter((l) => completedTitles.has(l.title)).length;
  const progress = lessons.length > 0 ? completedCount / lessons.length : 0;

  const goToLesson = (lesson) => {
    navigation.navigate("LessonScreen", {
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      userRole: userRole || "teacher",
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={normalize(26)} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{course} Lessons</Text>
          <View style={{ width: width * 0.08 }} />
        </View>

        {/* Progress bar — students only */}
        {isStudent && lessons.length > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>Your Progress</Text>
              <Text style={styles.progressCount}>{completedCount}/{lessons.length} completed</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
            </View>
          </View>
        )}

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#3b82f6" />
          </View>
        ) : lessons.length === 0 ? (
          <View style={styles.centered}>
            <Ionicons name="layers-outline" size={56} color="#c7d2fe" />
            <Text style={styles.emptyText}>No lessons yet</Text>
            <Text style={styles.emptySubText}>The admin hasn't added lessons for this course.</Text>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {lessons.map((lesson) => {
              const isDone = isStudent && completedTitles.has(lesson.title);
              const colors = lesson.colors?.length === 2 ? lesson.colors : ["#e0e7ff", "#c7d2fe"];
              const icon = lesson.icon || "book-outline";
              const iconColor = lesson.iconColor || "#6366f1";
              return (
                  <TouchableOpacity
                  key={lesson.id}
                  activeOpacity={0.9}
                  onPress={() => goToLesson(lesson)}
                  style={styles.cardShadow}
                >
                  <LinearGradient colors={colors} start={[0, 0]} end={[1, 1]} style={styles.card}>
                    <View style={styles.cardTextContainer}>
                      <Text style={styles.cardTitle}>{lesson.title}</Text>
                      <Text style={styles.cardSubtitle}>{lesson.subtitle || ""}</Text>

                      <TouchableOpacity style={styles.startButton} onPress={() => goToLesson(lesson)}>
                        <Ionicons name={isDone ? "checkmark-circle" : "play-circle"} size={16} color={isDone ? "#16a34a" : "#000"} />
                        <Text style={[styles.startText, isDone && { color: "#16a34a" }]}>{isDone ? "Completed" : "Start"}</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.cardRight}>
                      <Ionicons name={icon} size={normalize(60)} color={iconColor} />
                      {isDone && (
                        <View style={styles.doneCheck}>
                          <Ionicons name="checkmark-circle" size={22} color="#16a34a" />
                        </View>
                      )}
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}

            {/* Unlock next course banner — shown when all lessons are done */}
            {isStudent && completedCount === lessons.length && lessons.length > 0 && course === "PATHFIT 1" && (
              <TouchableOpacity
                style={styles.unlockBanner}
                activeOpacity={0.85}
                onPress={() => navigation.navigate("LessonList", { course: "PATHFIT 2", userRole: "student" })}
              >
                <View style={styles.unlockBannerLeft}>
                  <Ionicons name="lock-open-outline" size={28} color="#fff" />
                  <View>
                    <Text style={styles.unlockBannerTitle}>PATHFIT 2 Unlocked!</Text>
                    <Text style={styles.unlockBannerSub}>You completed all PATHFIT 1 lessons</Text>
                  </View>
                </View>
                <Ionicons name="arrow-forward-circle" size={28} color="#fff" />
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </View>

      {/* Add / Edit Lesson Modal — removed, admin manages lessons */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#e0f7fa", paddingTop: Platform.OS === "android" ? 25 : 0 },
  container: { flex: 1, paddingHorizontal: width * 0.05 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  emptyText: { fontSize: 17, fontWeight: "700", color: "#555", marginTop: 8 },
  emptySubText: { fontSize: 13, color: "#999", textAlign: "center", lineHeight: 20 },
  headerRow: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", marginVertical: height * 0.02,
  },
  backButton: {
    width: 40, height: 40, borderRadius: 12,
    justifyContent: "center", alignItems: "center", backgroundColor: "#fff",
    shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12, shadowRadius: 5, elevation: 3,
  },
  headerTitle: { fontSize: normalize(22), fontWeight: "bold", color: "#333" },
  cardShadow: {
    marginBottom: height * 0.025, borderRadius: 25,
    shadowColor: "#000", shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2, shadowRadius: 12, elevation: 8,
  },
  card: {
    flexDirection: "row", borderRadius: 25,
    padding: width * 0.05, alignItems: "center", justifyContent: "space-between",
  },
  cardTextContainer: { flex: 1, paddingRight: 12 },
  cardTitle: { fontSize: normalize(18), fontWeight: "bold", color: "#333" },
  cardSubtitle: { marginTop: 4, fontSize: normalize(14), fontWeight: "600", color: "#555" },
  startButton: {
    marginTop: 12, flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", paddingVertical: 8, paddingHorizontal: 14,
    borderRadius: 22, alignSelf: "flex-start",
    shadowColor: "#000", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1, shadowRadius: 5, elevation: 4,
  },
  startText: { fontWeight: "bold", fontSize: normalize(13), color: "#333", marginLeft: 6 },
  progressContainer: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    marginBottom: height * 0.02,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
  },
  progressLabelRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { fontSize: normalize(13), fontWeight: "600", color: "#333" },
  progressCount: { fontSize: normalize(13), fontWeight: "700", color: "#16a34a" },
  progressTrack: { height: 10, backgroundColor: "#e5e7eb", borderRadius: 10, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#16a34a", borderRadius: 10 },
  cardRight: { alignItems: "center", justifyContent: "center" },
  doneCheck: {
    position: "absolute", bottom: -6, right: -6,
    backgroundColor: "#fff", borderRadius: 12,
  },
  unlockBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#16a34a", borderRadius: 20, padding: 18, marginTop: 4,
    shadowColor: "#16a34a", shadowOpacity: 0.4, shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10, elevation: 8,
  },
  unlockBannerLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  unlockBannerTitle: { color: "#fff", fontWeight: "700", fontSize: normalize(15) },
  unlockBannerSub: { color: "rgba(255,255,255,0.8)", fontSize: normalize(12), marginTop: 2 },

  // Header add button
  addButton: {
    width: 40, height: 40, borderRadius: 12,
    justifyContent: "center", alignItems: "center", backgroundColor: "#3b82f6",
    shadowColor: "#3b82f6", shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3, shadowRadius: 5, elevation: 4,
  },

  // Manage mode actions
  manageActions: { flexDirection: "row", gap: 8, marginTop: 12, flexWrap: "wrap" },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#fff", paddingVertical: 6, paddingHorizontal: 10,
    borderRadius: 18,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
  },
  actionBtnText: { fontSize: normalize(12), fontWeight: "600" },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 40,
  },
  modalTitle: { fontSize: normalize(18), fontWeight: "700", color: "#1e3a5f", marginBottom: 16 },
  modalLabel: { fontSize: normalize(13), fontWeight: "600", color: "#555", marginBottom: 4 },
  modalInput: {
    borderWidth: 1, borderColor: "#e5e7eb", borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: normalize(14),
    color: "#111", marginBottom: 14, backgroundColor: "#f9fafb",
  },
  modalButtons: { flexDirection: "row", gap: 12, marginTop: 4 },
  cancelBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    borderWidth: 1, borderColor: "#e5e7eb", alignItems: "center",
  },
  cancelBtnText: { fontWeight: "600", color: "#555", fontSize: normalize(14) },
  saveBtn: {
    flex: 1, paddingVertical: 13, borderRadius: 12,
    backgroundColor: "#3b82f6", alignItems: "center",
  },
  saveBtnText: { fontWeight: "700", color: "#fff", fontSize: normalize(14) },
});
