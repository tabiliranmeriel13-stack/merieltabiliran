// screens/teacher/TeacherModules.js
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  SafeAreaView,
  Platform,
  Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { db } from "../../firebase";
import { doc, getDoc } from "firebase/firestore";

const { width } = Dimensions.get("window");
const scale = width / 375;
const normalize = (size) => Math.round(scale * size);

export default function TeacherModules({ navigation }) {
  const [moduleStatus, setModuleStatus] = useState({});

  const modules = [
    {
      id: "PATHFIT 1",
      title: "PATHFIT 1",
      subtitle: "Movement Enhancement",
      colors: ["#A8E6CF", "#B8F2C8"],
      icon: "barbell-outline",
      iconColor: "#07773bff",
    },
    {
      id: "PATHFIT 2",
      title: "PATHFIT 2",
      subtitle: "Mobility Training",
      colors: ["#C5C6F9", "#D9D6F7"],
      icon: "body-outline",
      iconColor: "#520e72ff",
    },
  ];

  // ================= LOAD MODULE STATUS =================
  useEffect(() => {
    const loadModules = async () => {
      let status = {};
      for (let mod of modules) {
        const snap = await getDoc(doc(db, "modules", mod.id));
        status[mod.id] = snap.exists() ? snap.data().open : true; // default open
      }
      setModuleStatus(status);
    };
    loadModules();
  }, []);

  // ================= OPEN LESSON =================
  const goToLessonList = (course) => {
    navigation.navigate("LessonList", { course, userRole: "teacher" });
  };

  // Render card
  const renderCard = (mod) => {
    return (
      <TouchableOpacity
        key={mod.id}
        activeOpacity={0.9}
        onPress={() => goToLessonList(mod.title)}
        style={styles.cardShadow}
      >
        <LinearGradient
          colors={mod.colors}
          start={[0, 0]}
          end={[1, 1]}
          style={styles.card}
        >
          <View style={styles.cardTextContainer}>
            <Text style={styles.cardTitle}>{mod.title}</Text>
            <Text style={styles.cardSubtitle}>{mod.subtitle}</Text>

            <TouchableOpacity
              style={styles.openButton}
              onPress={() => goToLessonList(mod.title)}
            >
              <Text style={styles.openText}>Open Lessons</Text>
            </TouchableOpacity>
          </View>

          {/* Icon */}
          <Ionicons name={mod.icon} size={normalize(60)} color={mod.iconColor} />
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={26} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Module</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Modules */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {modules.map((mod) => renderCard(mod))}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#e0f7fa",
    paddingTop: Platform.OS === "android" ? 30 : 0,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 20,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
  },
  cardShadow: {
    marginBottom: 20,
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  card: {
    flexDirection: "row",
    borderRadius: 25,
    padding: 20,
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTextContainer: { flex: 1, paddingRight: 70 },
  cardTitle: { fontSize: normalize(18), fontWeight: "bold", color: "#333" },
  cardSubtitle: { marginTop: 4, fontSize: normalize(14), fontWeight: "600", color: "#555" },
  openButton: {
    backgroundColor: "#ffffff",
    paddingVertical: 8,
    paddingHorizontal: 35,
    borderRadius: 22,
    marginTop: 12,
  },
  openText: { fontWeight: "bold", fontSize: normalize(13), color: "#333" },
});