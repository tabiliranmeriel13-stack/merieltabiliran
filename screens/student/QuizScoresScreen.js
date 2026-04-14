// screens/student/QuizScoresScreen.js
import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../../firebase";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";

const getGrade = (pct) => {
  if (pct >= 90) return { label: "Excellent", color: "#16a34a", bg: "#dcfce7", icon: "trophy" };
  if (pct >= 75) return { label: "Great",     color: "#2563eb", bg: "#dbeafe", icon: "ribbon" };
  if (pct >= 50) return { label: "Good",      color: "#d97706", bg: "#fef3c7", icon: "thumbs-up" };
  return           { label: "Needs Work",    color: "#dc2626", bg: "#fee2e2", icon: "refresh-circle" };
};

export default function QuizScoresScreen({ navigation }) {
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) { setLoading(false); return; }

    let unsub = () => {};

    const setup = async () => {
      // Fetch the user's studentId field (may differ from uid)
      let studentId = uid;
      try {
        const snap = await getDoc(doc(db, "users", uid));
        if (snap.exists() && snap.data().studentId) {
          studentId = snap.data().studentId;
        }
      } catch (_) {}

      // Query by studentId (which QuizScreen saves as userData.studentId || uid)
      const q = query(collection(db, "progress"), where("studentId", "==", studentId));
      unsub = onSnapshot(q, (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        // Sort newest first
        list.sort((a, b) => {
          const ta = a.timestamp?.seconds ?? 0;
          const tb = b.timestamp?.seconds ?? 0;
          return tb - ta;
        });
        setScores(list);
        setLoading(false);
      }, () => setLoading(false));
    };

    setup();
    return () => unsub();
  }, []);

  const avg = scores.length
    ? Math.round(scores.reduce((s, r) => s + (r.percentage ?? 0), 0) / scores.length)
    : 0;

  const best = scores.length
    ? Math.max(...scores.map((r) => r.percentage ?? 0))
    : 0;

  const formatDate = (ts) => {
    if (!ts) return "";
    const d = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quiz Scores</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Summary */}
          <View style={styles.summaryRow}>
            <View style={[styles.summaryBox, { backgroundColor: "#ede9fe" }]}>
              <Text style={[styles.summaryNum, { color: "#6366f1" }]}>{scores.length}</Text>
              <Text style={styles.summaryLabel}>Quizzes Taken</Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: "#dbeafe" }]}>
              <Text style={[styles.summaryNum, { color: "#2563eb" }]}>{avg}%</Text>
              <Text style={styles.summaryLabel}>Average</Text>
            </View>
            <View style={[styles.summaryBox, { backgroundColor: "#dcfce7" }]}>
              <Text style={[styles.summaryNum, { color: "#16a34a" }]}>{best}%</Text>
              <Text style={styles.summaryLabel}>Best Score</Text>
            </View>
          </View>

          {scores.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={60} color="#d1d5db" />
              <Text style={styles.emptyText}>No quiz scores yet.</Text>
              <Text style={styles.emptySubText}>Complete a lesson quiz to see your scores here.</Text>
            </View>
          ) : (
            scores.map((item) => {
              const pct = item.percentage ?? Math.round(((item.score ?? 0) / (item.total ?? 1)) * 100);
              const grade = getGrade(pct);
              return (
                <View key={item.id} style={styles.scoreCard}>
                  <View style={styles.scoreLeft}>
                    <View style={[styles.gradeIcon, { backgroundColor: grade.bg }]}>
                      <Ionicons name={grade.icon} size={22} color={grade.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.lessonTitle} numberOfLines={2}>{item.lessonTitle}</Text>
                      <Text style={styles.scoreDetail}>
                        {item.score ?? "?"} / {item.total ?? "?"} correct
                      </Text>
                      <Text style={styles.scoreDate}>{formatDate(item.timestamp)}</Text>
                    </View>
                  </View>
                  <View style={styles.scoreRight}>
                    <Text style={[styles.scorePercent, { color: grade.color }]}>{pct}%</Text>
                    <View style={[styles.gradeBadge, { backgroundColor: grade.bg }]}>
                      <Text style={[styles.gradeLabel, { color: grade.color }]}>{grade.label}</Text>
                    </View>
                  </View>
                </View>
              );
            })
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
  summaryRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
  summaryBox: { flex: 1, borderRadius: 14, padding: 14, alignItems: "center" },
  summaryNum: { fontSize: 24, fontWeight: "800" },
  summaryLabel: { fontSize: 10, color: "#6b7280", marginTop: 2, textAlign: "center" },
  scoreCard: {
    backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 3 }, shadowRadius: 8, elevation: 3,
  },
  scoreLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  gradeIcon: { width: 46, height: 46, borderRadius: 23, justifyContent: "center", alignItems: "center" },
  lessonTitle: { fontWeight: "700", fontSize: 14, color: "#1e1b4b", marginBottom: 2 },
  scoreDetail: { fontSize: 12, color: "#6b7280" },
  scoreDate: { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  scoreRight: { alignItems: "flex-end", gap: 6 },
  scorePercent: { fontSize: 22, fontWeight: "800" },
  gradeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  gradeLabel: { fontSize: 11, fontWeight: "700" },
  emptyContainer: { alignItems: "center", marginTop: 60, gap: 8 },
  emptyText: { fontSize: 16, fontWeight: "600", color: "#6b7280" },
  emptySubText: { fontSize: 13, color: "#9ca3af", textAlign: "center", paddingHorizontal: 30 },
});
