// screens/teacher/StudentVideos.js
// Teacher view: see all student-submitted video links
import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Linking, ActivityIndicator, Platform, Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { db } from "../../firebase";
import { collection, onSnapshot, doc, getDoc, deleteDoc } from "firebase/firestore";

export default function StudentVideos({ navigation }) {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen to all student video submissions in real-time
    const unsub = onSnapshot(collection(db, "studentVideoSubmissions"), async (snap) => {
      const items = [];
      const promises = snap.docs.map(async (d) => {
        const data = d.data();
        if (!data.link) return;

        // Fetch student name from users collection
        let studentName = data.studentId;
        try {
          const userSnap = await getDoc(doc(db, "users", data.studentId));
          if (userSnap.exists()) studentName = userSnap.data().name || data.studentId;
        } catch (_) {}

        items.push({
          id: d.id,
          studentId: data.studentId,
          studentName,
          lessonTitle: data.lessonTitle,
          moduleIndex: data.moduleIndex,
          link: data.link,
          submittedAt: data.submittedAt,
        });
      });

      await Promise.all(promises);

      // Sort by lesson title then student name
      items.sort((a, b) =>
        a.lessonTitle.localeCompare(b.lessonTitle) || a.studentName.localeCompare(b.studentName)
      );

      setSubmissions(items);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Submission",
      `Remove ${item.studentName}'s video submission for "${item.lessonTitle}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete", style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "studentVideoSubmissions", item.id));
            } catch (e) {
              Alert.alert("Error", "Failed to delete submission.");
            }
          },
        },
      ]
    );
  };

  const formatDate = (ts) => {
    if (!ts?.seconds) return "";
    return new Date(ts.seconds * 1000).toLocaleDateString(undefined, {
      month: "short", day: "numeric", year: "numeric",
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Student Video Submissions</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#ea580c" style={{ marginTop: 60 }} />
      ) : submissions.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="videocam-off-outline" size={56} color="#d1d5db" />
          <Text style={styles.emptyTitle}>No submissions yet</Text>
          <Text style={styles.emptySub}>Students haven't submitted any video links yet.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {submissions.map((item) => (
            <View key={item.id} style={styles.card}>
              {/* Student info */}
              <View style={styles.cardTop}>
                <View style={styles.avatarCircle}>
                  <Ionicons name="person" size={16} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{item.studentName}</Text>
                  {item.submittedAt ? (
                    <Text style={styles.dateText}>{formatDate(item.submittedAt)}</Text>
                  ) : null}
                </View>
              </View>

              {/* Lesson + module */}
              <Text style={styles.lessonTitle}>{item.lessonTitle}</Text>
              <Text style={styles.moduleText}>Video module #{item.moduleIndex + 1}</Text>

              {/* Open link */}
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => Linking.openURL(item.link)}
                activeOpacity={0.85}
              >
                <Ionicons name="play-circle-outline" size={16} color="#fff" />
                <Text style={styles.linkBtnText}>Watch Submitted Video</Text>
              </TouchableOpacity>

              {/* Delete */}
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => handleDelete(item)}
                activeOpacity={0.85}
              >
                <Ionicons name="trash-outline" size={15} color="#ef4444" />
                <Text style={styles.deleteBtnText}>Delete Submission</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f9fafb", paddingTop: Platform.OS === "android" ? 25 : 0 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#e5e7eb",
    backgroundColor: "#fff",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: "#f3f4f6", justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111" },
  list: { padding: 16, gap: 14 },
  card: {
    backgroundColor: "#fff", borderRadius: 16, padding: 16,
    shadowColor: "#000", shadowOpacity: 0.07, shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8, elevation: 4,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  avatarCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: "#3b82f6", justifyContent: "center", alignItems: "center",
  },
  studentName: { fontSize: 15, fontWeight: "700", color: "#1f2937" },
  dateText: { fontSize: 11, color: "#9ca3af", marginTop: 1 },
  lessonTitle: { fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 2 },
  moduleText: { fontSize: 12, color: "#6b7280", marginBottom: 14 },
  linkBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: "#ea580c",
    paddingVertical: 11, borderRadius: 12,
  },
  linkBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  deleteBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, marginTop: 8, paddingVertical: 9, borderRadius: 12,
    borderWidth: 1, borderColor: "#fca5a5", backgroundColor: "#fff5f5",
  },
  deleteBtnText: { color: "#ef4444", fontWeight: "600", fontSize: 13 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: "#374151", marginTop: 16 },
  emptySub: { fontSize: 13, color: "#9ca3af", textAlign: "center", marginTop: 8, lineHeight: 20 },
});
