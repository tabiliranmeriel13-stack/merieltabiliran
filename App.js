// App.js
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { auth, db } from "./firebase";
import { doc, getDoc } from "firebase/firestore";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import autoSyncService from "./services/autoSyncService";

// Public Screens
import OnboardingScreen from "./screens/OnboardingScreen";
import RoleSelectScreen from "./screens/RoleSelectScreen";
import StudentLogin from "./screens/student/StudentLogin";
import StudentRegister from "./screens/student/StudentRegister";
import TeacherLogin from "./screens/teacher/TeacherLogin";
import TeacherRegister from "./screens/teacher/TeacherRegister";

// Student Screens
import StudentDashboard from "./screens/StudentDashboard";
import LessonsCompletedScreen from "./screens/student/LessonsCompletedScreen";
import QuizScoresScreen from "./screens/student/QuizScoresScreen";
import DownloadedVideosScreen from "./screens/student/DownloadedVideosScreen";

// Teacher Screens
import LessonList from "./screens/teacher/LessonList";
import LessonScreen from "./screens/teacher/LessonScreen";
import QuizScreen from "./screens/teacher/QuizScreen";
import TeacherDashboard from "./screens/TeacherDashboard";
import TeacherModules from "./screens/teacher/TeacherModules";
import ManageStudents from "./screens/teacher/ManageStudents";
import StudentVideos from "./screens/teacher/StudentVideos";

//admin screens
import AdminLogin from "./screens/admin/AdminLogin";
import AdminDashboard from "./screens/admin/AdminDashboard";

const Stack = createNativeStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Start auto-sync service
    autoSyncService.start();

    // Listen for auth state
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        setUser(u);
        try {
          const docSnap = await getDoc(doc(db, "users", u.uid));
          if (docSnap.exists()) setRole(docSnap.data().role);
        } catch (e) {
          console.log("Error fetching role:", e);
        }
      } else {
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });

    return () => {
      unsub();
      autoSyncService.stop();
    };
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#42c474" />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // Web is admin-only; mobile handles student/teacher
  const isWeb = Platform.OS === "web";

  const initialRoute = isWeb
    ? user && role === "admin"
      ? "AdminDashboard"
      : "AdminLogin"
    : user
    ? role === "student"
      ? "StudentDashboard"
      : role === "teacher"
      ? "TeacherDashboard"
      : "Onboarding"
    : "Onboarding";

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator initialRouteName={initialRoute} screenOptions={{ headerShown: false }}>
          {/* Admin Screens (web) */}
          <Stack.Screen name="AdminLogin" component={AdminLogin} />
          <Stack.Screen name="AdminDashboard" component={AdminDashboard} />

          {/* Public Screens (app) */}
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="RoleSelect" component={RoleSelectScreen} />
          <Stack.Screen name="StudentLogin" component={StudentLogin} />
          <Stack.Screen name="StudentRegister" component={StudentRegister} />
          <Stack.Screen name="TeacherLogin" component={TeacherLogin} />
          <Stack.Screen name="TeacherRegister" component={TeacherRegister} />

          {/* Student Screens */}
          <Stack.Screen name="StudentDashboard" component={StudentDashboard} />
          <Stack.Screen name="LessonsCompleted" component={LessonsCompletedScreen} />
          <Stack.Screen name="QuizScores" component={QuizScoresScreen} />
          <Stack.Screen name="DownloadedVideos" component={DownloadedVideosScreen} />

          {/* Teacher Screens */}
          <Stack.Screen name="LessonList" component={LessonList} />
          <Stack.Screen name="LessonScreen" component={LessonScreen} />
          <Stack.Screen name="QuizScreen" component={QuizScreen} />
          <Stack.Screen name="TeacherDashboard" component={TeacherDashboard} />
          <Stack.Screen name="TeacherModules" component={TeacherModules} />
          <Stack.Screen name="ManageStudents" component={ManageStudents} />
          <Stack.Screen name="StudentVideos" component={StudentVideos} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}