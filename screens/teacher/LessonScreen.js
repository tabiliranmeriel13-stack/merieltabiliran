// LessonScreen.js — view only (content managed by admin)
import { useEffect, useState, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Image, Dimensions, Modal, StatusBar, ActivityIndicator,
  TextInput, Alert, KeyboardAvoidingView, Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";
import { db, auth } from "../../firebase";
import { getCachedVideoUri, cacheVideo } from "../../services/videoCacheService";
import {
  collection, query, where, onSnapshot, doc, setDoc,
  serverTimestamp, getDoc,
} from "firebase/firestore";

const { width, height } = Dimensions.get("window");

const resolveImageUrl = (url) => {
  if (!url) return url;
  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) return `https://drive.google.com/uc?export=view&id=${driveMatch[1]}`;
  const driveOpen = url.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveOpen) return `https://drive.google.com/uc?export=view&id=${driveOpen[1]}`;
  return url;
};

function VideoModule({ url, isStudent }) {
  const remoteUrl = resolveImageUrl(url);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cached, setCached] = useState(false);

  // Always initialise with the remote URL — never change the source passed to useVideoPlayer
  const player = useVideoPlayer({ uri: remoteUrl }, (p) => { p.loop = false; });

  useEffect(() => {
    let cancelled = false;
    async function checkCache() {
      const localUri = await getCachedVideoUri(remoteUrl);
      if (localUri && !cancelled) {
        // Swap source on the existing player instead of recreating it
        player.replace({ uri: localUri });
        setCached(true);
      }
    }
    checkCache();
    return () => { cancelled = true; };
  }, [remoteUrl]);

  const handleDownload = async () => {
    if (downloading || cached) return;
    setDownloading(true);
    try {
      const savedUri = await cacheVideo(remoteUrl, ({ fraction }) => setProgress(fraction));
      if (savedUri) {
        player.replace({ uri: savedUri });
        setCached(true);
      }
    } catch (e) {
      Alert.alert("Download failed", "Could not save video. Check your connection.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <View>
      <VideoView
        player={player}
        style={styles.video}
        fullscreenOptions={{ isFullscreenButtonHidden: false }}
        allowsPictureInPicture
      />
      {/* Download badge — students only */}
      {isStudent && (
        <View style={styles.videoBadgeRow}>
          {cached ? (
            <View style={[styles.downloadBadge, styles.cachedBadge]}>
              <Ionicons name="cloud-done-outline" size={13} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.downloadText}>Available offline</Text>
            </View>
          ) : downloading ? (
            <View style={styles.downloadBadge}>
              <ActivityIndicator size="small" color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.downloadText}>Downloading… {Math.round(progress * 100)}%</Text>
            </View>
          ) : (
            <TouchableOpacity style={[styles.downloadBadge, styles.downloadBtn]} onPress={handleDownload} activeOpacity={0.8}>
              <Ionicons name="download-outline" size={13} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.downloadText}>Download for offline</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

// Student video submission input per module
function StudentVideoSubmit({ lessonTitle, moduleIndex }) {
  const [link, setLink] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const uid = auth.currentUser?.uid;
  const stableId = lessonTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const docId = `${uid}_${stableId}_${moduleIndex}`;

  useEffect(() => {
    if (!uid) return;
    getDoc(doc(db, "studentVideoSubmissions", docId)).then((snap) => {
      if (snap.exists() && snap.data().link) {
        setLink(snap.data().link);
        setSaved(true);
      }
    });
  }, [docId]);

  const handleSubmit = async () => {
    if (!link.trim()) {
      Alert.alert("Empty link", "Please paste your video link first.");
      return;
    }
    setSubmitting(true);
    try {
      await setDoc(doc(db, "studentVideoSubmissions", docId), {
        studentId: uid,
        lessonTitle,
        moduleIndex,
        link: link.trim(),
        submittedAt: serverTimestamp(),
      });
      setSaved(true);
      Alert.alert("Submitted", "Your video link has been submitted.");
    } catch (e) {
      Alert.alert("Error", "Failed to submit. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.submitBox}>
      <View style={styles.submitRow}>
        <Ionicons name="videocam-outline" size={14} color="#ea580c" style={{ marginRight: 6 }} />
        <TextInput
          style={[styles.submitInput, saved && styles.submitInputSaved]}
          placeholder="Paste video link..."
          placeholderTextColor="#bbb"
          value={link}
          onChangeText={(t) => { setLink(t); setSaved(false); }}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!submitting && !saved}
        />
        <TouchableOpacity
          style={[styles.submitBtn, saved && styles.submitBtnSaved, submitting && { opacity: 0.6 }]}
          onPress={saved ? undefined : handleSubmit}
          disabled={submitting || saved}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name={saved ? "checkmark" : "arrow-up-circle-outline"} size={18} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
      {saved && <Text style={styles.submitDoneText}>✓ Submitted</Text>}
    </View>
  );
}

export default function LessonScreen({ route, navigation }) {
  const { lessonTitle, userRole } = route.params;
  const isStudent = userRole === "student";
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fullScreenImage, setFullScreenImage] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [markingDone, setMarkingDone] = useState(false);
  const [progressLoaded, setProgressLoaded] = useState(!isStudent);
  const [hasReadAll, setHasReadAll] = useState(false);
  const scrollRef = useRef(null);

  // If lesson is already completed or has no content, treat as read
  const canMarkComplete = completed || hasReadAll || (lesson && (lesson.modules || []).length === 0);

  // Fetch lesson content
  useEffect(() => {
    const q = query(collection(db, "lessons"), where("title", "==", lessonTitle));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const d = snap.docs[0];
        setLesson({ id: d.id, ...d.data() });
      } else {
        setLesson(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [lessonTitle]);

  // Load completion status for students (realtime)
  useEffect(() => {
    if (!isStudent) return;
    const uid = auth.currentUser?.uid;
    if (!uid) { setProgressLoaded(true); return; }
    const stableId = lessonTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const progressRef = doc(db, "lessonProgress", `${uid}_${stableId}`);
    const unsub = onSnapshot(progressRef, (snap) => {
      setCompleted(snap.exists() && snap.data().completed === true);
      setProgressLoaded(true);
    }, () => setProgressLoaded(true));
    return () => unsub();
  }, [lessonTitle, isStudent]);

  const handleMarkCompleted = async () => {
    if (completed || markingDone) return;
    if (!canMarkComplete) {
      Alert.alert(
        "Read the lesson first",
        "Please scroll through the entire lesson before marking it as completed."
      );
      return;
    }
    setMarkingDone(true);
    try {
      const uid = auth.currentUser?.uid;
      const stableId = lessonTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await setDoc(doc(db, "lessonProgress", `${uid}_${stableId}`), {
        studentId: uid,
        lessonTitle,
        completed: true,
        completedAt: serverTimestamp(),
      });
      setCompleted(true);
    } catch (e) {
      console.log("Error marking lesson complete:", e);
    } finally {
      setMarkingDone(false);
    }
  };

  if (loading || !progressLoaded) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  const modules = lesson?.modules || [];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.75}>
        <Ionicons name="chevron-back" size={20} color="#1e40af" />
      </TouchableOpacity>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onScroll={({ nativeEvent }) => {
          if (hasReadAll) return;
          const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
          const isAtBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 60;
          if (isAtBottom) setHasReadAll(true);
        }}
        scrollEventThrottle={200}
      >
        {modules.length === 0 ? (
          <View style={styles.emptyContent}>
            <Ionicons name="document-text-outline" size={56} color="#c7d2fe" />
            <Text style={styles.emptyText}>No content yet</Text>
            <Text style={styles.emptySubText}>The admin hasn't added content for this lesson.</Text>
          </View>
        ) : (
          <View style={styles.contentCard}>
            {modules.map((module, index) => (
              <View key={index}>
                {module.type === "text" && (
                  <View style={styles.textBlock}>
                    {module.title ? <Text style={styles.textTitle}>{module.title}</Text> : null}
                    <Text style={styles.moduleText}>{module.content}</Text>
                  </View>
                )}

                {module.type === "image" && module.url ? (
                  <View style={styles.mediaBlock}>
                    {module.title ? <Text style={styles.mediaLabel}>{module.title}</Text> : null}
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => setFullScreenImage(resolveImageUrl(module.url))}
                    >
                      <Image
                        source={{ uri: resolveImageUrl(module.url) }}
                        style={styles.lessonImage}
                      />
                      <View style={styles.imageOverlay}>
                        <Ionicons name="expand-outline" size={18} color="#fff" />
                        <Text style={styles.imageOverlayText}>Tap to expand</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {module.type === "video" && module.url ? (
                  <View style={styles.mediaBlock}>
                    {module.title ? <Text style={styles.mediaLabel}>{module.title}</Text> : null}
                    <VideoModule url={module.url} isStudent={isStudent} />
                    {/* Only students can submit their video link */}
                    {isStudent && (
                      <StudentVideoSubmit lessonTitle={lessonTitle} moduleIndex={index} />
                    )}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {isStudent && (
          <>
            <TouchableOpacity
              style={[
                styles.completedCheckRow,
                completed && styles.completedCheckRowDone,
                !canMarkComplete && !completed && styles.completedCheckRowLocked,
                markingDone && { opacity: 0.6 },
              ]}
              onPress={handleMarkCompleted}
              disabled={markingDone || completed}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, completed && styles.checkboxChecked, !canMarkComplete && !completed && styles.checkboxLocked]}>
                {markingDone ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : completed ? (
                  <Ionicons name="checkmark" size={16} color="#fff" />
                ) : !canMarkComplete ? (
                  <Ionicons name="lock-closed" size={13} color="#9ca3af" />
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.checkboxLabel, completed && styles.checkboxLabelDone, !canMarkComplete && !completed && styles.checkboxLabelLocked]}>
                  {completed ? "Lesson Completed" : "Mark as Completed"}
                </Text>
                {!canMarkComplete && !completed && (
                  <Text style={styles.checkboxHint}>Scroll to the end to unlock</Text>
                )}
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quizButton}
              onPress={() => navigation.navigate("QuizScreen", { lessonTitle })}
            >
              <Ionicons name="help-circle-outline" size={20} color="#fff" />
              <Text style={styles.quizText}>Take the Quiz</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Full Screen Image Modal */}
      <Modal
        visible={!!fullScreenImage}
        transparent
        animationType="fade"
        onRequestClose={() => setFullScreenImage(null)}
      >
        <View style={styles.fullScreenContainer}>
          <StatusBar hidden />
          <TouchableOpacity style={styles.closeButton} onPress={() => setFullScreenImage(null)}>
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
          <Image
            source={{ uri: fullScreenImage }}
            style={styles.fullScreenImage}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0f4ff" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },

  backButton: {
    position: "absolute",
    top: 48,
    left: 16,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },

  scrollContent: { padding: 16, paddingBottom: 40 },

  contentCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 4,
  },

  textBlock: { padding: 20 },
  textTitle: { fontSize: 16, fontWeight: "700", color: "#1e3a5f", marginBottom: 8 },
  moduleText: { fontSize: 14, lineHeight: 24, color: "#444" },

  mediaBlock: { padding: 16 },
  mediaLabel: {
    fontSize: 13, fontWeight: "600", color: "#3b82f6",
    marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5,
  },
  lessonImage: {
    width: "100%", height: 210, borderRadius: 10,
    resizeMode: "cover", backgroundColor: "#e8edf5",
  },
  imageOverlay: {
    position: "absolute", bottom: 10, right: 10,
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  imageOverlayText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  video: { width: "100%", height: 220, borderRadius: 10, backgroundColor: "#000" },
  downloadBadge: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 20, alignSelf: "flex-start",
    marginTop: 6,
  },
  cachedBadge: { backgroundColor: "rgba(22,163,74,0.85)" },
  downloadBtn: { backgroundColor: "#3b82f6" },
  videoBadgeRow: { flexDirection: "row", marginTop: 6 },
  downloadText: { color: "#fff", fontSize: 11, fontWeight: "600" },

  /* Student video submission */
  submitBox: {
    marginTop: 10,
    backgroundColor: "#fff7ed",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#fed7aa",
  },
  submitRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  submitInput: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
    color: "#111",
  },
  submitInputSaved: { borderColor: "#16a34a", backgroundColor: "#f0fdf4" },
  submitBtn: {
    width: 34, height: 34, borderRadius: 8,
    backgroundColor: "#ea580c",
    justifyContent: "center", alignItems: "center",
    marginLeft: 8,
  },
  submitBtnSaved: { backgroundColor: "#16a34a" },
  submitDoneText: {
    fontSize: 11, color: "#16a34a", fontWeight: "600",
    marginTop: 4, marginLeft: 20,
  },

  /* Empty state */
  emptyContent: { alignItems: "center", marginTop: 80, marginBottom: 40 },
  emptyText: { fontSize: 17, fontWeight: "700", color: "#555", marginTop: 14 },
  emptySubText: { fontSize: 13, color: "#999", marginTop: 6, textAlign: "center", lineHeight: 20 },

  /* Quiz button */
  quizButton: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    gap: 8, backgroundColor: "#3b82f6", padding: 16, borderRadius: 14, marginTop: 12,
    shadowColor: "#3b82f6", shadowOpacity: 0.35, shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8, elevation: 5,
  },
  quizText: { color: "#fff", fontSize: 16, fontWeight: "700" },

  /* Completed row */
  completedCheckRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", padding: 16, borderRadius: 14, marginTop: 20,
    borderWidth: 2, borderColor: "#d1d5db",
    shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6, elevation: 3,
  },
  completedCheckRowDone: { borderColor: "#16a34a", backgroundColor: "#f0fdf4" },
  checkbox: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2,
    borderColor: "#9ca3af", justifyContent: "center", alignItems: "center", backgroundColor: "#fff",
  },
  checkboxChecked: { backgroundColor: "#16a34a", borderColor: "#16a34a" },
  checkboxLabel: { fontSize: 15, fontWeight: "600", color: "#374151" },
  checkboxLabelDone: { color: "#16a34a" },
  checkboxLabelLocked: { color: "#9ca3af" },
  checkboxHint: { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  completedCheckRowLocked: { borderColor: "#e5e7eb", backgroundColor: "#f9fafb" },
  checkboxLocked: { borderColor: "#d1d5db", backgroundColor: "#f3f4f6" },

  /* Full screen image */
  fullScreenContainer: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center", alignItems: "center",
  },
  fullScreenImage: { width, height },
  closeButton: {
    position: "absolute", top: 44, right: 20, zIndex: 10,
    backgroundColor: "rgba(255,255,255,0.15)", padding: 10, borderRadius: 25,
  },
});
