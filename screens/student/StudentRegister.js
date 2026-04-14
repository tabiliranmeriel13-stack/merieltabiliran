// studentregister.js
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import React, { useState, useRef, useEffect } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Animated,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../../firebase";
import Logo from "../../assets/pathfit-logo.png";

export default function StudentRegister({ navigation }) {
  const [name, setName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [section, setSection] = useState("A");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [tooltip, setTooltip] = useState(null); // which field tooltip is visible

  const nameLabelAnim = useRef(new Animated.Value(name ? 1 : 0)).current;
  const idLabelAnim = useRef(new Animated.Value(studentId ? 1 : 0)).current;
  const emailLabelAnim = useRef(new Animated.Value(email ? 1 : 0)).current;
  const passwordLabelAnim = useRef(new Animated.Value(password ? 1 : 0)).current;
  const confirmPasswordLabelAnim = useRef(new Animated.Value(confirmPassword ? 1 : 0)).current;
  const buttonAnim = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      Animated.timing(logoScale, { toValue: 0.7, duration: 300, useNativeDriver: true }).start();
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      Animated.timing(logoScale, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const animateLabel = (anim, focus) => {
    Animated.timing(anim, { toValue: focus ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  };

  const animateButton = () => {
    Animated.sequence([
      Animated.timing(buttonAnim, { toValue: 0.95, duration: 100, useNativeDriver: true }),
      Animated.timing(buttonAnim, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
  };

  // Field hint messages shown when ? is tapped
  const fieldHints = {
    name: "Enter your full name (e.g. Juan Dela Cruz). This field is required.",
    studentId: "Enter your school-issued Student ID number. This field is required.",
    section: "Select the section you are enrolled in.",
    email: "Enter a valid email address (e.g. juan@email.com). This field is required.",
    password: "Password must be at least 6 characters long.",
    confirmPassword: "Re-enter your password to confirm it matches.",
  };

  const validate = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = "Full name is required.";
    if (!studentId.trim()) newErrors.studentId = "Student ID is required.";
    if (!email.trim()) {
      newErrors.email = "Email is required.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = "Enter a valid email address.";
    }
    if (!password) {
      newErrors.password = "Password is required.";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters.";
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const register = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await setDoc(doc(db, "users", userCredential.user.uid), {
        role: "student",
        name,
        studentId,
        section,
        email,
      });
      await signOut(auth);
      Alert.alert("Success", "Account created successfully", [
        { text: "OK", onPress: () => navigation.replace("StudentLogin") },
      ]);
    } catch (error) {
      Alert.alert("Registration Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleTooltip = (field) => {
    setTooltip((prev) => (prev === field ? null : field));
  };

  // Renders the ? icon + tooltip bubble for a field
  const FieldHint = ({ field }) => (
    <View style={styles.hintContainer}>
      <TouchableOpacity onPress={() => toggleTooltip(field)} style={styles.hintIcon}>
        <Ionicons name="help-circle-outline" size={20} color="#1D4ED8" />
      </TouchableOpacity>
      {tooltip === field && (
        <View style={styles.tooltipBubble}>
          <Text style={styles.tooltipText}>{fieldHints[field]}</Text>
        </View>
      )}
    </View>
  );

  return (
    <LinearGradient colors={["#dbeafe", "#bfdbfe"]} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <Animated.Image source={Logo} style={[styles.logo, { transform: [{ scale: logoScale }] }]} />
          <Text style={styles.title}>Student Register</Text>
          <Text style={styles.subtitle}>Create your student account</Text>

          <View style={styles.card}>
            {/* Full Name */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.name && styles.inputError]}>
                <Ionicons name="person-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[styles.label, {
                      top: nameLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                      fontSize: nameLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                      color: nameLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#1D4ED8"] }),
                    }]}
                  >Full Name</Animated.Text>
                  <TextInput
                    value={name}
                    onChangeText={(v) => { setName(v); if (errors.name) setErrors((e) => ({ ...e, name: null })); }}
                    style={styles.input}
                    onFocus={() => animateLabel(nameLabelAnim, true)}
                    onBlur={() => animateLabel(nameLabelAnim, name !== "")}
                  />
                </View>
                <FieldHint field="name" />
              </View>
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            {/* Student ID */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.studentId && styles.inputError]}>
                <Ionicons name="card-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[styles.label, {
                      top: idLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                      fontSize: idLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                      color: idLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#1D4ED8"] }),
                    }]}
                  >Student ID</Animated.Text>
                  <TextInput
                    value={studentId}
                    onChangeText={(v) => { setStudentId(v); if (errors.studentId) setErrors((e) => ({ ...e, studentId: null })); }}
                    style={styles.input}
                    onFocus={() => animateLabel(idLabelAnim, true)}
                    onBlur={() => animateLabel(idLabelAnim, studentId !== "")}
                  />
                </View>
                <FieldHint field="studentId" />
              </View>
              {errors.studentId && <Text style={styles.errorText}>{errors.studentId}</Text>}
            </View>

            {/* Section Picker */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, { paddingVertical: Platform.OS === "ios" ? 14 : 10 }]}>
                <Ionicons name="grid-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <Picker
                  selectedValue={section}
                  onValueChange={(itemValue) => setSection(itemValue)}
                  style={{ flex: 1, color: "#065f46" }}
                >
                  <Picker.Item label="Section A" value="A" />
                  <Picker.Item label="Section B" value="B" />
                  <Picker.Item label="Section C" value="C" />
                </Picker>
                <FieldHint field="section" />
              </View>
            </View>

            {/* Email */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
                <Ionicons name="mail-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[styles.label, {
                      top: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                      fontSize: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                      color: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#1D4ED8"] }),
                    }]}
                  >Email</Animated.Text>
                  <TextInput
                    value={email}
                    onChangeText={(v) => { setEmail(v); if (errors.email) setErrors((e) => ({ ...e, email: null })); }}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                    onFocus={() => animateLabel(emailLabelAnim, true)}
                    onBlur={() => animateLabel(emailLabelAnim, email !== "")}
                  />
                </View>
                <FieldHint field="email" />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            {/* Password */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
                <Ionicons name="lock-closed-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[styles.label, {
                      top: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                      fontSize: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                      color: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#1D4ED8"] }),
                    }]}
                  >Password</Animated.Text>
                  <TextInput
                    value={password}
                    onChangeText={(v) => { setPassword(v); if (errors.password) setErrors((e) => ({ ...e, password: null })); }}
                    secureTextEntry={!showPassword}
                    style={styles.input}
                    onFocus={() => animateLabel(passwordLabelAnim, true)}
                    onBlur={() => animateLabel(passwordLabelAnim, password !== "")}
                  />
                </View>
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#1D4ED8" />
                </TouchableOpacity>
                <FieldHint field="password" />
              </View>
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
                <Ionicons name="lock-closed-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text
                    style={[styles.label, {
                      top: confirmPasswordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                      fontSize: confirmPasswordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                      color: confirmPasswordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: ["#9CA3AF", "#1D4ED8"] }),
                    }]}
                  >Confirm Password</Animated.Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={(v) => { setConfirmPassword(v); if (errors.confirmPassword) setErrors((e) => ({ ...e, confirmPassword: null })); }}
                    secureTextEntry={!showConfirmPassword}
                    style={styles.input}
                    onFocus={() => animateLabel(confirmPasswordLabelAnim, true)}
                    onBlur={() => animateLabel(confirmPasswordLabelAnim, confirmPassword !== "")}
                  />
                </View>
                <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                  <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#1D4ED8" />
                </TouchableOpacity>
                <FieldHint field="confirmPassword" />
              </View>
              {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
            </View>

            {/* Register Button */}
            <Animated.View style={{ transform: [{ scale: buttonAnim }], width: "100%" }}>
              <TouchableOpacity
                style={styles.button}
                onPress={() => { animateButton(); register(); }}
                disabled={loading}
              >
                <LinearGradient colors={["#3b82f6", "#1d4ed8"]} style={styles.gradientButton}>
                  {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>REGISTER</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity onPress={() => navigation.replace("StudentLogin")}>
              <Text style={styles.link}>Back to Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContainer: { flexGrow: 1, alignItems: "center", justifyContent: "center", paddingVertical: 30, paddingHorizontal: 20 },
  logo: { width: 130, height: 130, marginBottom: 15 },
  title: { fontSize: 28, fontWeight: "700", color: "#1D4ED8" },
  subtitle: { fontSize: 14, color: "#4b5563", marginBottom: 20 },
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
  fieldBlock: { width: "100%", marginBottom: 4 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 4,
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === "ios" ? 14 : 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  inputError: {
    borderColor: "#ef4444",
    backgroundColor: "#fff1f2",
  },
  icon: { marginRight: 10 },
  input: { fontSize: 16, flex: 1, color: "#1e3a8a" },
  label: { position: "absolute", left: 12, fontWeight: "500" },
  errorText: { color: "#ef4444", fontSize: 12, marginBottom: 8, marginLeft: 4 },
  hintContainer: { position: "relative", marginLeft: 6 },
  hintIcon: { padding: 2 },
  tooltipBubble: {
    position: "absolute",
    right: 0,
    top: 28,
    backgroundColor: "#1D4ED8",
    borderRadius: 8,
    padding: 10,
    width: 200,
    zIndex: 999,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 10,
  },
  tooltipText: { color: "#fff", fontSize: 12, lineHeight: 18 },
  button: { width: "100%", borderRadius: 15, marginTop: 10 },
  gradientButton: { paddingVertical: 15, alignItems: "center", borderRadius: 15 },
  buttonText: { color: "#FFF", fontWeight: "700", fontSize: 16 },
  link: { marginTop: 15, color: "#1D4ED8", fontWeight: "600" },
});
