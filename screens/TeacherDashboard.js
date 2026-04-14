// teacherdashboard.js
import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Dimensions,
  Alert,
  Animated,
  SafeAreaView,
  Platform,
  TextInput,
  ActivityIndicator,} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { doc, getDoc, updateDoc, collection, onSnapshot, deleteDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const { width } = Dimensions.get("window");

export default function TeacherDashboard({ navigation }) {
  const drawerWidth = width * 0.72;
  const slideAnim = useRef(new Animated.Value(-drawerWidth)).current;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeScreen, setActiveScreen] = useState("dashboard");



  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(true);

  const features = [
    {
      title: "Modules",
      subtitle: "View PATHFIT learning modules",
      icon: "book-outline",
      category: "Modules",
      screen: "TeacherModules",
      color: "#EEF2FF",
    },
    {
      title: "Manage Students",
      subtitle: "Track quiz results & progress",
      icon: "people-outline",
      category: "Classes",
      screen: "ManageStudents",
      color: "#E8FFF1",
    },
    {
      title: "Student Videos",
      subtitle: "View submitted video executions",
      icon: "videocam-outline",
      category: "Classes",
      screen: "StudentVideos",
      color: "#FFF7ED",
    },
  ];

  // ================= FETCH USER =================
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (uid) {
          const snap = await getDoc(doc(db, "users", uid));
          if (snap.exists()) {
            setUserData(snap.data());
            setEditName(snap.data().name);
          }
        }
      } catch (err) {
        Alert.alert("Error", "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  // ================= FETCH NOTIFICATIONS =================
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const unsub = onSnapshot(collection(db, "users", uid, "notifications"), (snap) => {
      const notifList = [];
      snap.forEach((doc) => notifList.push({ id: doc.id, ...doc.data() }));
      notifList.sort((a, b) => b.timestamp?.seconds - a.timestamp?.seconds);
      setNotifications(notifList);
      setNotifLoading(false);
    });

    return () => unsub();
  }, []);

  const filteredFeatures = features;

  // ================= DRAWER =================
  const openDrawer = () => {
    Animated.timing(slideAnim, { toValue: 0, duration: 280, useNativeDriver: true }).start();
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    Animated.timing(slideAnim, { toValue: -drawerWidth, duration: 280, useNativeDriver: true }).start();
    setDrawerOpen(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigation.replace("RoleSelect");
    } catch (error) {
      Alert.alert("Logout Error", error.message);
    }
  };

  // ================= PROFILE =================
  const saveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert("Validation", "Name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const uid = auth.currentUser.uid;
      await updateDoc(doc(db, "users", uid), { name: editName });
      setUserData({ ...userData, name: editName });
      Alert.alert("Success", "Profile updated!");
      setActiveScreen("profile");
    } catch (err) {
      Alert.alert("Error", "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  // ================= MARK NOTIFICATION AS READ =================
  const markAsRead = async (notifId) => {
    const uid = auth.currentUser.uid;
    try {
      await updateDoc(doc(db, "users", uid, "notifications", notifId), { read: true });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
    } catch (err) {
      console.log("Error marking notification as read:", err.message);
    }
  };
  // ================= DELETE NOTIFICATION =================
const deleteNotification = async (notifId) => {
  const uid = auth.currentUser.uid;

  Alert.alert(
    "Delete Notification",
    "Are you sure you want to delete this notification?",
    [
      { text: "Cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", uid, "notifications", notifId));

            // Update UI instantly
            setNotifications((prev) => prev.filter((n) => n.id !== notifId));
          } catch (err) {
            Alert.alert("Error", "Failed to delete notification");
          }
        },
      },
    ]
  );
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={{ flex: 1 }}>
        {/* ================= DRAWER ================= */}
        <Animated.View style={[styles.drawer, { width: drawerWidth, transform: [{ translateX: slideAnim }] }]}>
          <View style={styles.drawerHeader}>
            <Image source={require("../assets/profile.png")} style={styles.drawerProfile} />
            <Text style={styles.drawerName}>{userData?.name || "Teacher"}</Text>
            <Text style={styles.drawerEmail}>{auth.currentUser?.email}</Text>
          </View>

          <TouchableOpacity style={styles.drawerItem} onPress={() => { setActiveScreen("dashboard"); closeDrawer(); }}>
            <Ionicons name="home-outline" size={20} />
            <Text style={styles.drawerText}>Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.drawerItem} onPress={() => { setActiveScreen("profile"); closeDrawer(); }}>
            <Ionicons name="person-outline" size={20} />
            <Text style={styles.drawerText}>Profile</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.drawerItem} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="red" />
            <Text style={[styles.drawerText, { color: "red" }]}>Logout</Text>
          </TouchableOpacity>
        </Animated.View>

        {drawerOpen && <TouchableOpacity style={styles.overlay} onPress={closeDrawer} />}

        {/* ================= DASHBOARD ================= */}
        {activeScreen === "dashboard" && (
          <ScrollView style={{ flex: 1, padding: 20 }}>
            <View style={styles.header}>
              <TouchableOpacity onPress={openDrawer}>
                <Ionicons name="menu" size={28} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setActiveScreen("profile")}>
                <Image source={require("../assets/profile.png")} style={styles.profileIcon} />
              </TouchableOpacity>
            </View>

            <Text style={styles.greeting}>Hello, {userData?.name || "Teacher"} 👋</Text>
            <Text style={styles.subGreeting}>Manage your classes and modules</Text>

            <View style={styles.cardsGrid}>
              {filteredFeatures.map((item) => (
                <TouchableOpacity
                  key={item.title}
                  style={[styles.card, { backgroundColor: item.color }]}
                  onPress={() => {
                    if (item.screen) {
                      navigation.navigate(item.screen);
                    }
                  }}
                >
                  <View style={styles.cardLeft}>
                    <View style={styles.iconCircle}>
                      <Ionicons name={item.icon} size={22} color="#000" />
                    </View>
                    <View>
                      <Text style={styles.cardTitle}>{item.title}</Text>
                      <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={22} color="#555" />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        )}

        {/* ================= PROFILE ================= */}
        {activeScreen === "profile" && (
          <ScrollView contentContainerStyle={styles.profileContainer}>
            {loading ? (
              <ActivityIndicator size="large" />
            ) : (
              <View style={styles.profileCard}>
                <Image source={require("../assets/profile.png")} style={styles.bigProfile} />
                <Text style={styles.profileName}>{userData?.name || "Teacher"}</Text>
                <Text style={styles.profileEmail}>{auth.currentUser?.email}</Text>

                <TouchableOpacity style={[styles.backBtn, { marginTop: 10 }]} onPress={() => setActiveScreen("editProfile")}>
                  <Text style={{ color: "#fff" }}>Edit Profile</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.backBtn, { marginTop: 10, backgroundColor: "#555" }]} onPress={() => setActiveScreen("dashboard")}>
                  <Text style={{ color: "#fff" }}>Back to Dashboard</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        )}

        {/* ================= EDIT PROFILE ================= */}
        {activeScreen === "editProfile" && (
          <ScrollView contentContainerStyle={styles.profileContainer}>
            <View style={styles.profileCard}>
              <Image source={require("../assets/profile.png")} style={styles.bigProfile} />
              <Text style={{ fontSize: 18, fontWeight: "bold", marginBottom: 10 }}>Edit Profile</Text>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={{
                  width: "100%",
                  borderWidth: 1,
                  borderColor: "#ccc",
                  borderRadius: 10,
                  padding: 10,
                  marginBottom: 20,
                  fontSize: 16,
                }}
                placeholder="Enter your name"
              />
              <TouchableOpacity style={[styles.backBtn, { marginBottom: 10 }]} onPress={saveProfile} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: "#fff" }}>Save</Text>}
              </TouchableOpacity>

              <TouchableOpacity style={[styles.backBtn, { backgroundColor: "#555" }]} onPress={() => setActiveScreen("profile")}>
                <Text style={{ color: "#fff" }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#ECECEC", borderRadius: 20, paddingHorizontal: 15, marginBottom: 20 },
  searchInput: { flex: 1, marginLeft: 10, height: 40 },
  categoryBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 18, backgroundColor: "#E5E7EB", borderRadius: 20, marginRight: 10, gap: 6 },
  activeCategory: { backgroundColor: "#3c6963" },
  categoryText: { fontWeight: "600" },
  cardsGrid: { marginTop: 10 },
  card: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 18, borderRadius: 16, marginBottom: 15, shadowColor: "#000", shadowOpacity: 0.05, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3 },
  cardLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#fff", justifyContent: "center", alignItems: "center" },
  cardTitle: { fontWeight: "bold", fontSize: 16 },
  cardSubtitle: { color: "#555", fontSize: 13 },
  drawer: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#fff", padding: 20, zIndex: 1000, elevation: 10 },
  drawerHeader: { alignItems: "center", marginBottom: 30 },
  drawerProfile: { width: 80, height: 80, borderRadius: 40 },
  drawerName: { fontWeight: "bold", marginTop: 10, fontSize: 18 },
  drawerEmail: { fontSize: 12, color: "gray" },
  drawerItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 15 },
  drawerText: { fontSize: 16 },
  overlay: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, backgroundColor: "rgba(0,0,0,0.3)" },
  profileContainer: { flex: 1, justifyContent: "center", alignItems: "center", paddingVertical: 40 },
  profileCard: { backgroundColor: "#fff", padding: 30, borderRadius: 20, alignItems: "center", width: "85%", shadowColor: "#000", shadowOpacity: 0.05, shadowOffset: { width: 0, height: 1 }, shadowRadius: 3 },
  bigProfile: { width: 120, height: 120, borderRadius: 60 },
  profileName: { fontSize: 22, fontWeight: "bold", marginTop: 15 },
  profileEmail: { color: "gray", marginBottom: 20 },
  backBtn: { backgroundColor: "#000", paddingVertical: 10, paddingHorizontal: 25, borderRadius: 20, justifyContent: "center", alignItems: "center" },
});