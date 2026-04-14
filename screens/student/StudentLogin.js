// studentlogin.js
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useState, useRef, useEffect } from "react";
import {
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  Easing,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../../firebase";
import Logo from "../../assets/pathfit-logo.png";

export default function StudentLogin({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Animations
  const emailLabelAnim = useRef(new Animated.Value(email ? 1 : 0)).current;
  const passwordLabelAnim = useRef(new Animated.Value(password ? 1 : 0)).current;
  const buttonAnim = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(1)).current;

  // Keyboard animation for logo
  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      Animated.timing(logoScale, {
        toValue: 0.6,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const animateLabel = (anim, focus) => {
    Animated.timing(anim, {
      toValue: focus ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  const login = async () => {
    if (!email || !password) {
      Alert.alert("Error", "All fields are required");
      return;
    }

    setLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userDoc = await getDoc(doc(db, "users", userCredential.user.uid));

      if (!userDoc.exists()) throw new Error("User data not found");
      if (userDoc.data().role !== "student") {
        Alert.alert("Error", "You are not allowed to login as Student");
        await auth.signOut();
        return;
      }

      navigation.reset({
        index: 0,
        routes: [{ name: "StudentDashboard" }],
      });
    } catch (e) {
      Alert.alert("Login Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={["#e0f2fe", "#bae6fd"]} style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContainer}
            keyboardShouldPersistTaps="handled"
          >
            {/* Back Button */}
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.replace("RoleSelect")}
            >
              <Ionicons name="arrow-back-outline" size={24} color="#2563eb" />
            </TouchableOpacity>

            {/* Animated Logo */}
            <Animated.Image
              source={Logo}
              style={[styles.logo, { transform: [{ scale: logoScale }] }]}
            />

            <Text style={styles.title}>Login Student</Text>
            <Text style={styles.subtitle}>Login to your student account</Text>

            {/* Card Container */}
            <View style={styles.card}>
              {/* Email Input */}
              <View style={styles.inputWrapper}>
                <Ionicons name="mail-outline" size={22} color="#9CA3AF" style={styles.inputIcon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[
                      styles.inputLabel,
                      {
                        top: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                        fontSize: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                        color: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#2563eb"] }),
                      },
                    ]}
                  >
                    Email
                  </Animated.Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.inputField}
                    onFocus={() => animateLabel(emailLabelAnim, true)}
                    onBlur={() => animateLabel(emailLabelAnim, email !== "")}
                  />
                </View>
              </View>

              {/* Password Input */}
              <View style={styles.inputWrapper}>
                <Ionicons name="lock-closed-outline" size={22} color="#9CA3AF" style={styles.inputIcon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[
                      styles.inputLabel,
                      {
                        top: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                        fontSize: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                        color: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#2563eb"] }),
                      },
                    ]}
                  >
                    Password
                  </Animated.Text>
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    style={styles.inputField}
                    onFocus={() => animateLabel(passwordLabelAnim, true)}
                    onBlur={() => animateLabel(passwordLabelAnim, password !== "")}
                  />
                </View>
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={22}
                    color="#2563eb"
                  />
                </TouchableOpacity>
              </View>

              {/* Login Button */}
              <Animated.View style={{ transform: [{ scale: buttonAnim }], width: "100%" }}>
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => {
                    animateButton();
                    login();
                  }}
                  disabled={loading}
                >
                  <LinearGradient colors={["#3b82f6", "#2563eb"]} style={styles.gradientButton}>
                    {loading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.buttonText}>Login</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              {/* Register Link */}
              <TouchableOpacity onPress={() => navigation.navigate("StudentRegister")}>
                <Text style={styles.linkText}>Don't have an account? Register</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  backBtn: { position: "absolute", top: 50, left: 20 },
  logo: { width: 130, height: 130, marginBottom: 15 },
  title: { fontSize: 28, fontWeight: "700", color: "#1e293b", marginBottom: 5 },
  subtitle: { fontSize: 14, color: "#64748b", marginBottom: 20 },

  card: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 25,
    padding: 25,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 15,
    elevation: 8,
    alignItems: "center",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 14 : 10,
  },
  inputIcon: { marginRight: 10 },
  inputField: { fontSize: 16, flex: 1, color: "#1e293b" },
  inputLabel: { position: "absolute", left: 12, fontWeight: "500" },

  button: { width: "100%", borderRadius: 15, marginTop: 10 },
  gradientButton: {
    paddingVertical: 15,
    alignItems: "center",
    borderRadius: 15,
  },
  buttonText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
  linkText: { marginTop: 15, color: "#2563eb", fontWeight: "600" },
});