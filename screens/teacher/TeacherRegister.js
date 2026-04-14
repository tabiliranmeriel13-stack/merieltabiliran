// TeacherRegister.js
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
import { Ionicons } from "@expo/vector-icons";
import { auth, db } from "../../firebase";
import Logo from "../../assets/pathfit-logo.png";

export default function TeacherRegister({ navigation }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [idLink, setIdLink] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [tooltip, setTooltip] = useState(null);

  const nameLabelAnim = useRef(new Animated.Value(0)).current;
  const emailLabelAnim = useRef(new Animated.Value(0)).current;
  const passwordLabelAnim = useRef(new Animated.Value(0)).current;
  const confirmPasswordLabelAnim = useRef(new Animated.Value(0)).current;
  const idNumberLabelAnim = useRef(new Animated.Value(0)).current;
  const idLinkLabelAnim = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => {
      Animated.timing(logoScale, { toValue: 0.7, duration: 300, useNativeDriver: true }).start();
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      Animated.timing(logoScale, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    });
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  const animateLabel = (anim, focus) => {
    Animated.timing(anim, { toValue: focus ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  };

  const fieldHints = {
    name: "Enter your full name (e.g. Maria Santos). This field is required.",
    idNumber: "Enter your school-issued Teacher ID number. This field is required.",
    idLink: "Paste a Google Drive link to a photo of your ID for verification. This field is required.",
    email: "Enter a valid email address (e.g. teacher@school.com). This field is required.",
    password: "Password must be at least 6 characters long.",
    confirmPassword: "Re-enter your password to confirm it matches.",
  };

  const validate = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = "Full name is required.";
    if (!idNumber.trim()) newErrors.idNumber = "ID number is required.";
    if (!idLink.trim()) {
      newErrors.idLink = "ID picture link is required.";
    } else if (!idLink.startsWith("http")) {
      newErrors.idLink = "Enter a valid URL (e.g. https://drive.google.com/...).";
    }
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
        name,
        email,
        role: "teacher",
        idNumber,
        idImageLink: idLink,
      });
      await signOut(auth);
      Alert.alert("Success", "Teacher account created", [
        { text: "OK", onPress: () => navigation.replace("TeacherLogin") },
      ]);
    } catch (error) {
      Alert.alert("Registration Error", error.message);
    }
    setLoading(false);
  };

  const toggleTooltip = (field) => {
    setTooltip((prev) => (prev === field ? null : field));
  };

  const FieldHint = ({ field }) => (
    <View style={styles.hintContainer}>
      <TouchableOpacity onPress={() => toggleTooltip(field)} style={styles.hintIcon}>
        <Ionicons name="help-circle-outline" size={20} color="#16a34a" />
      </TouchableOpacity>
      {tooltip === field && (
        <View style={styles.tooltipBubble}>
          <Text style={styles.tooltipText}>{fieldHints[field]}</Text>
        </View>
      )}
    </View>
  );

  return (
    <LinearGradient colors={["#d1fae5", "#a7f3d0"]} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
          <Animated.Image source={Logo} style={[styles.logo, { transform: [{ scale: logoScale }] }]} />
          <Text style={styles.title}>Teacher Register</Text>

          <View style={styles.card}>

            {/* NAME */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.name && styles.inputError]}>
                <Ionicons name="person-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: nameLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: nameLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>Name</Animated.Text>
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

            {/* ID NUMBER */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.idNumber && styles.inputError]}>
                <Ionicons name="card-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: idNumberLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: idNumberLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>ID Number</Animated.Text>
                  <TextInput
                    value={idNumber}
                    onChangeText={(v) => { setIdNumber(v); if (errors.idNumber) setErrors((e) => ({ ...e, idNumber: null })); }}
                    style={styles.input}
                    onFocus={() => animateLabel(idNumberLabelAnim, true)}
                    onBlur={() => animateLabel(idNumberLabelAnim, idNumber !== "")}
                  />
                </View>
                <FieldHint field="idNumber" />
              </View>
              {errors.idNumber && <Text style={styles.errorText}>{errors.idNumber}</Text>}
            </View>

            {/* ID PICTURE DRIVE LINK */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.idLink && styles.inputError]}>
                <Ionicons name="link-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: idLinkLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: idLinkLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>ID Picture (Drive Link)</Animated.Text>
                  <TextInput
                    value={idLink}
                    onChangeText={(v) => { setIdLink(v); if (errors.idLink) setErrors((e) => ({ ...e, idLink: null })); }}
                    style={styles.input}
                    autoCapitalize="none"
                    keyboardType="url"
                    onFocus={() => animateLabel(idLinkLabelAnim, true)}
                    onBlur={() => animateLabel(idLinkLabelAnim, idLink !== "")}
                  />
                </View>
                <FieldHint field="idLink" />
              </View>
              {errors.idLink && <Text style={styles.errorText}>{errors.idLink}</Text>}
            </View>

            {/* EMAIL */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.email && styles.inputError]}>
                <Ionicons name="mail-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: emailLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>Email</Animated.Text>
                  <TextInput
                    value={email}
                    onChangeText={(v) => { setEmail(v); if (errors.email) setErrors((e) => ({ ...e, email: null })); }}
                    style={styles.input}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    onFocus={() => animateLabel(emailLabelAnim, true)}
                    onBlur={() => animateLabel(emailLabelAnim, email !== "")}
                  />
                </View>
                <FieldHint field="email" />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            {/* PASSWORD */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.password && styles.inputError]}>
                <Ionicons name="lock-closed-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: passwordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>Password</Animated.Text>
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
                  <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#16a34a" />
                </TouchableOpacity>
                <FieldHint field="password" />
              </View>
              {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
            </View>

            {/* CONFIRM PASSWORD */}
            <View style={styles.fieldBlock}>
              <View style={[styles.inputWrapper, errors.confirmPassword && styles.inputError]}>
                <Ionicons name="lock-closed-outline" size={22} color="#9CA3AF" style={styles.icon} />
                <View style={{ flex: 1 }}>
                  <Animated.Text style={[styles.label, {
                    top: confirmPasswordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [18, -8] }),
                    fontSize: confirmPasswordLabelAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 12] }),
                  }]}>Confirm Password</Animated.Text>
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
                  <Ionicons name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} size={22} color="#16a34a" />
                </TouchableOpacity>
                <FieldHint field="confirmPassword" />
              </View>
              {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
            </View>

            {/* REGISTER BUTTON */}
            <TouchableOpacity style={styles.button} onPress={register} disabled={loading}>
              <LinearGradient colors={["#16a34a", "#059669"]} style={styles.gradientButton}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>REGISTER</Text>}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.replace("TeacherLogin")}>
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
  scrollContainer: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 20 },
  logo: { width: 130, height: 130, marginBottom: 20 },
  title: { fontSize: 28, fontWeight: "700", color: "#065f46", marginBottom: 20 },
  card: { width: "100%", backgroundColor: "#fff", borderRadius: 25, padding: 25 },
  fieldBlock: { width: "100%", marginBottom: 4 },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    backgroundColor: "#f0fdf4",
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: "transparent",
  },
  inputError: {
    borderColor: "#ef4444",
    backgroundColor: "#fff1f2",
  },
  icon: { marginRight: 8 },
  input: { flex: 1, fontSize: 16, color: "#065f46", paddingVertical: 18 },
  label: { position: "absolute", left: 12, fontWeight: "500", color: "#9CA3AF" },
  errorText: { color: "#ef4444", fontSize: 12, marginBottom: 8, marginLeft: 4 },
  hintContainer: { position: "relative", marginLeft: 6 },
  hintIcon: { padding: 2 },
  tooltipBubble: {
    position: "absolute",
    right: 0,
    top: 28,
    backgroundColor: "#065f46",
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
  button: { marginTop: 10, borderRadius: 15 },
  gradientButton: { paddingVertical: 15, alignItems: "center", borderRadius: 15 },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  link: { marginTop: 15, color: "#16a34a", fontWeight: "600", textAlign: "center" },
});
