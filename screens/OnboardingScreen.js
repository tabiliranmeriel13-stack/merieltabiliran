import React from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

export default function OnboardingScreen({ navigation }) {
  return (
    <LinearGradient
      colors={["#98edfaff", "#8ffadaff"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.content}>
        <Image
          source={require("../assets/pathfit-logo.png")}
          style={styles.hero}
        />
        <Text style={styles.title}>Start Your Fitness Journey</Text>
        <Text style={styles.subtitle}>
          Build healthy habits and achieve your goals step by step with PathFit.
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.replace("RoleSelect")}
      >
        <Text style={styles.buttonText}>Get Started</Text>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 50,
  },
  content: {
    alignItems: "center",
    marginTop: height * 0.08,
  },
  hero: {
    width: width * 0.85,
    height: height * 0.32,
    resizeMode: "contain",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    color: "#1b1b1b",
    marginTop: 20,
  },
  subtitle: {
    fontSize: 15,
    textAlign: "center",
    color: "#444",
    marginTop: 10,
    paddingHorizontal: 35,
    lineHeight: 22,
  },
  button: {
    width: width - 50,
    backgroundColor: "#42c474",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.2,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 3 },
      },
      android: { elevation: 3 },
      web: { boxShadow: "0px 3px 5px rgba(0,0,0,0.2)" },
    }),
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
});