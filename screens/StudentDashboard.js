// studentdashboard.js

import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  RefreshControl,
  Dimensions,
  Alert,
  Animated,
  SafeAreaView,
  Platform,
  ActivityIndicator,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { signOut } from "firebase/auth";
import { doc, getDoc, setDoc, collection, onSnapshot, query, where } from "firebase/firestore";
import { auth, db } from "../firebase";
import OfflineContentManager from '../components/OfflineContentManager';
import offlineContentService from '../services/offlineContentService';
import DownloadedVideosScreen from './student/DownloadedVideosScreen';

const { width } = Dimensions.get("window");

// PATHFIT 1 lessons that must all be completed to unlock PATHFIT 2
// No longer hardcoded — fetched dynamically from Firestore

function OfflineTabs() {
  const [tab, setTab] = useState("sync");
  return (
    <View style={{ flex: 1 }}>
      {/* Tab bar */}
      <View style={offlineTabStyles.tabBar}>
        <TouchableOpacity
          style={[offlineTabStyles.tab, tab === "sync" && offlineTabStyles.tabActive]}
          onPress={() => setTab("sync")}
        >
          <Ionicons name="cloud-upload-outline" size={16} color={tab === "sync" ? "#3b82f6" : "#6b7280"} />
          <Text style={[offlineTabStyles.tabText, tab === "sync" && offlineTabStyles.tabTextActive]}>Sync</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[offlineTabStyles.tab, tab === "videos" && offlineTabStyles.tabActive]}
          onPress={() => setTab("videos")}
        >
          <Ionicons name="download-outline" size={16} color={tab === "videos" ? "#3b82f6" : "#6b7280"} />
          <Text style={[offlineTabStyles.tabText, tab === "videos" && offlineTabStyles.tabTextActive]}>Downloaded Videos</Text>
        </TouchableOpacity>
      </View>
      {/* Tab content */}
      {tab === "sync" ? (
        <OfflineContentManager />
      ) : (
        <DownloadedVideosScreen embedded />
      )}
    </View>
  );
}

const offlineTabStyles = StyleSheet.create({
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, paddingVertical: 12,
    borderBottomWidth: 2, borderBottomColor: "transparent",
  },
  tabActive: { borderBottomColor: "#3b82f6" },
  tabText: { fontSize: 13, fontWeight: "600", color: "#6b7280" },
  tabTextActive: { color: "#3b82f6" },
});

export default function StudentDashboard({ navigation }) {
  const drawerWidth = width * 0.72;
  const slideAnim = useRef(new Animated.Value(-drawerWidth)).current;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState("dashboard");

  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [moduleStatus, setModuleStatus] = useState({});

  const [pathfit1Completed, setPathfit1Completed] = useState(false);
  const [pathfit2Unlocked, setPathfit2Unlocked] = useState(false);
  const [refreshing, setRefreshing] = useState(false);


  // Offline content state
  const [pendingSyncCount, setPendingSyncCount] = useState(0);

  const modulesList = [
    { title: "PATHFIT 1", subtitle: "Movement Enhancement", icon: "walk-outline", color: "#c9f7d6" },
    { title: "PATHFIT 2", subtitle: "Mobility Training", icon: "body-outline", color: "#e1dcff" },
  ];



  // ================= FETCH USER =================
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (uid) {
          const snap = await getDoc(doc(db, "users", uid));
          if (snap.exists()) {
            const data = snap.data();
            setUserData(data);
            setPathfit2Unlocked(data.pathfit2Unlocked === true);
          }
        }
      } catch (err) {
        Alert.alert("Error", "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
    loadSyncStatus();
  }, []);

  // Listen to PATHFIT 1 lesson completions — dynamically checks against actual lessons in Firestore
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    let pathfit1Titles = [];
    let completedTitles = new Set();

    const checkAllDone = () => {
      if (pathfit1Titles.length === 0) return;
      const allDone = pathfit1Titles.every((t) => completedTitles.has(t));
      setPathfit1Completed(allDone);
    };

    // Listen to PATHFIT 1 lessons
    const unsubLessons = onSnapshot(
      query(collection(db, "lessons"), where("course", "==", "PATHFIT 1")),
      (snap) => {
        pathfit1Titles = snap.docs.map((d) => d.data().title);
        checkAllDone();
      },
      () => {}
    );

    // Listen to this student's lesson progress
    const unsubProgress = onSnapshot(
      collection(db, "lessonProgress"),
      (snap) => {
        completedTitles = new Set();
        snap.forEach((d) => {
          const data = d.data();
          if (data.studentId === uid && data.completed) completedTitles.add(data.lessonTitle);
        });
        checkAllDone();
      },
      () => {}
    );

    return () => {
      unsubLessons();
      unsubProgress();
    };
  }, []);

  // Load pending sync status
  const loadSyncStatus = async () => {
    try {
      const count = await offlineContentService.getPendingSyncCount();
      setPendingSyncCount(count);
    } catch (error) {
      console.log('Error loading sync status:', error);
    }
  };

  // ================= UNLOCK PATHFIT 2 =================
  const handleUnlockPathfit2 = async () => {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      await setDoc(doc(db, "users", uid), { pathfit2Unlocked: true }, { merge: true });
      setPathfit2Unlocked(true);
    } catch (err) {
      Alert.alert("Error", "Failed to unlock PATHFIT 2");
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const uid = auth.currentUser?.uid;
      if (uid) {
        const snap = await getDoc(doc(db, "users", uid));
        if (snap.exists()) {
          const data = snap.data();
          setUserData(data);
          setPathfit2Unlocked(data.pathfit2Unlocked === true);
        }
      }
      await loadSyncStatus();
    } catch (err) {
      console.log("Refresh error:", err);
    } finally {
      setRefreshing(false);
    }
  };

  // ================= DRAWER =================
  const openDrawer = () => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    Animated.timing(slideAnim, {
      toValue: -drawerWidth,
      duration: 280,
      useNativeDriver: true,
    }).start();
    setDrawerOpen(false);
  };

  // ================= LOGOUT =================
  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.replace("RoleSelect");
    } catch (error) {
      Alert.alert("Logout Error", error.message);
    }
  };

  // ================= NAVIGATION =================
  const goToLessonList = (course) => {
    navigation.navigate("LessonList", { course, userRole: "student" });
  };

  // ================= FILTER MODULES =================
  const filteredModules = modulesList;

  // ================= RENDER MODULE CARD =================
  const renderCard = (module) => {
    const isPathfit2 = module.title === "PATHFIT 2";

    // PATHFIT 1: always accessible
    // PATHFIT 2: accessible only after student completed all PATHFIT 1 lessons AND tapped Unlock
    const canAccess = isPathfit2 ? pathfit2Unlocked : true;
    const showUnlockBtn = isPathfit2 && pathfit1Completed && !pathfit2Unlocked;

    return (
      <TouchableOpacity
        key={module.title}
        style={[styles.card, { backgroundColor: module.color, opacity: canAccess || showUnlockBtn ? 1 : 0.5 }]}
        activeOpacity={0.9}
        onPress={() => {
          if (!canAccess) {
            Alert.alert("PATHFIT 2 Locked", "Complete all lessons in PATHFIT 1 first to unlock PATHFIT 2.");
            return;
          }
          goToLessonList(module.title);
        }}
      >
        <View style={styles.cardLeft}>
          <View style={styles.iconCircle}>
            <Ionicons name={module.icon} size={22} color="#000" />
          </View>
          <View>
            <Text style={styles.cardTitle}>{module.title}</Text>
            <Text style={styles.cardSubtitle}>{module.subtitle}</Text>
            {isPathfit2 && !pathfit1Completed && (
              <Text style={styles.lockHint}>Complete PATHFIT 1 to unlock</Text>
            )}
          </View>
        </View>

        {showUnlockBtn ? (
          <TouchableOpacity
            style={styles.unlockBtn}
            onPress={handleUnlockPathfit2}
          >
            <Ionicons name="lock-open-outline" size={16} color="#fff" />
            <Text style={styles.unlockBtnText}>Unlock</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Ionicons
              name={canAccess ? "play-circle" : "lock-closed"}
              size={20}
              color="#000"
            />
            <Text style={{ fontWeight: "600" }}>{canAccess ? "Start Learning" : "Locked"}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        {/* ================= DRAWER ================= */}
        <Animated.View
          style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: slideAnim }] }]}
        >
          <View style={styles.drawerHeader}>
            <Image source={require("../assets/profile.png")} style={styles.drawerProfile} />
            <Text style={styles.drawerName}>{userData?.name || "Student"}</Text>
            <Text style={styles.drawerEmail}>{auth.currentUser?.email}</Text>
          </View>

          <TouchableOpacity
            style={styles.drawerItem}
            onPress={() => {
              setActiveScreen("dashboard");
              closeDrawer();
            }}
          >
            <Ionicons name="home-outline" size={20} />
            <Text style={styles.drawerText}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.drawerItem}
            onPress={() => {
              setActiveScreen("offline");
              closeDrawer();
            }}
          >
            <Ionicons name="cloud-download-outline" size={20} />
            <Text style={styles.drawerText}>Offline Content</Text>
            {pendingSyncCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{pendingSyncCount}</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.drawerItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="red" />
            <Text style={[styles.drawerText, { color: "red" }]}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>

        {drawerOpen && <TouchableOpacity style={styles.overlay} onPress={closeDrawer} />}

        {/* ================= DASHBOARD ================= */}
        {activeScreen === "dashboard" && (
          <ScrollView
            style={{ flex: 1, padding: 20 }}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} colors={["#3b82f6"]} tintColor="#3b82f6" />
            }
          >
            {/* HEADER */}
            <View style={styles.header}>
              <TouchableOpacity onPress={openDrawer}>
                <Ionicons name="menu" size={28} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActiveScreen("profile")}>
                <Image source={require("../assets/profile.png")} style={styles.profileIcon} />
              </TouchableOpacity>
            </View>

            <Text style={styles.greeting}>Welcome, {userData?.name || "Student"} 👋</Text>
            <Text style={styles.subGreeting}>Start your PathFit learning journey</Text>

            {/* SYNC STATUS BANNER */}
            {pendingSyncCount > 0 && (
              <TouchableOpacity 
                style={styles.syncBanner}
                onPress={() => setActiveScreen("offline")}
              >
                <View style={styles.syncBannerContent}>
                  <Ionicons name="cloud-upload-outline" size={20} color="#856404" />
                  <Text style={styles.syncBannerText}>
                    ⚠️ {pendingSyncCount} quiz{pendingSyncCount > 1 ? 'zes' : ''} pending sync
                  </Text>
                </View>
                <Text style={styles.syncBannerButton}>Sync Now →</Text>
              </TouchableOpacity>
            )}

            {/* MODULE CARDS */}
            {filteredModules.map((mod) => renderCard(mod))}

            {/* QUICK ACCESS */}
            <Text style={styles.sectionLabel}>My Progress</Text>
            <View style={styles.quickRow}>
              <TouchableOpacity
                style={[styles.quickCard, { backgroundColor: "#dcfce7" }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate("LessonsCompleted")}
              >
                <View style={[styles.quickIcon, { backgroundColor: "#16a34a" }]}>
                  <Ionicons name="checkmark-done-outline" size={22} color="#fff" />
                </View>
                <Text style={styles.quickTitle}>Lessons{"\n"}Completed</Text>
                <Ionicons name="chevron-forward" size={16} color="#16a34a" style={{ marginTop: 4 }} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickCard, { backgroundColor: "#ede9fe" }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate("QuizScores")}
              >
                <View style={[styles.quickIcon, { backgroundColor: "#6366f1" }]}>
                  <Ionicons name="stats-chart-outline" size={22} color="#fff" />
                </View>
                <Text style={styles.quickTitle}>Quiz{"\n"}Scores</Text>
                <Ionicons name="chevron-forward" size={16} color="#6366f1" style={{ marginTop: 4 }} />
              </TouchableOpacity>
            </View>


          </ScrollView>
        )}

        {/* ================= PROFILE ================= */}
        {activeScreen === "profile" && (
          <View style={styles.profileContainer}>
            {loading ? (
              <ActivityIndicator size="large" />
            ) : (
              <View style={styles.profileCard}>
                <Image source={require("../assets/profile.png")} style={styles.bigProfile} />
                <Text style={styles.profileName}>{userData?.name || "Student"}</Text>
                <Text style={styles.profileEmail}>{auth.currentUser?.email}</Text>

                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => setActiveScreen("dashboard")}
                >
                  <Text style={{ color: "#fff" }}>Back to Dashboard</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ================= OFFLINE CONTENT MANAGER ================= */}
        {activeScreen === "offline" && (
          <View style={{ flex: 1 }}>
            <View style={styles.offlineHeader}>
              <TouchableOpacity onPress={() => setActiveScreen("dashboard")}>
                <Ionicons name="arrow-back" size={24} />
              </TouchableOpacity>
              <Text style={styles.offlineTitle}>Offline Content</Text>
              <View style={{ width: 24 }} />
            </View>
            <OfflineTabs />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F4F7FB", paddingTop: Platform.OS === "android" ? 25 : 0 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  greeting: { fontSize: 26, fontWeight: "bold", marginTop: 20 },
  subGreeting: { color: "#777", marginBottom: 20 },
  profileIcon: { width: 40, height: 40, borderRadius: 30 },

  card: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderRadius: 16,
    marginBottom: 15,
  },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", justifyContent: "center", alignItems: "center" },
  cardTitle: { fontWeight: "bold", fontSize: 16 },
  cardSubtitle: { color: "#555", fontSize: 10 },
  lockHint: { color: "#b45309", fontSize: 10, marginTop: 2, fontWeight: "600" },
  unlockBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#22c55e",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  unlockBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  drawer: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#fff", padding: 20, zIndex: 1000, elevation: 10 },
  drawerHeader: { alignItems: "center", marginBottom: 30 },
  drawerProfile: { width: 80, height: 80, borderRadius: 40 },
  drawerName: { fontWeight: "bold", marginTop: 10, fontSize: 18 },
  drawerEmail: { fontSize: 12, color: "gray" },
  drawerItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 15 },
  drawerText: { fontSize: 16 },
  overlay: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.3)" },
  profileContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  profileCard: { backgroundColor: "#fff", padding: 30, borderRadius: 20, alignItems: "center", width: "85%" },
  bigProfile: { width: 120, height: 120, borderRadius: 60 },
  profileName: { fontSize: 22, fontWeight: "bold", marginTop: 15 },
  profileEmail: { color: "gray", marginBottom: 20 },
  backBtn: { backgroundColor: "#060607", paddingVertical: 10, paddingHorizontal: 25, borderRadius: 20 },
  badge: {
    backgroundColor: "#FF3B30",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  syncBanner: {
    backgroundColor: "#FFF3CD",
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  syncBannerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  syncBannerText: {
    color: "#856404",
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  syncBannerButton: {
    color: "#0066CC",
    fontWeight: "bold",
    fontSize: 13,
  },
  offlineHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  offlineTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginTop: 8,
    marginBottom: 12,
  },
  quickRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  quickCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    alignItems: "flex-start",
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  quickTitle: {
    fontWeight: "700",
    fontSize: 14,
    color: "#1e1b4b",
    lineHeight: 20,
  },
});