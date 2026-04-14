import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View, Dimensions } from "react-native";
import Logo from "../assets/pathfit-logo.png";

const { width } = Dimensions.get("window");

export default function RoleSelectScreen({ navigation }) {
  return (
    <View style={styles.container}>
      
      <View style={styles.header}>

        {/* Logo */}
        <Image source={Logo} style={styles.logo} />

        <Text style={styles.title}>PATHfit</Text>

      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={[styles.btn, styles.studentBtn]}
          onPress={() => navigation.replace("StudentLogin")}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>I am a Student</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.teacherBtn]}
          onPress={() => navigation.replace("TeacherLogin")}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>I am a Teacher</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>Choose your role to continue</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "rgb(101, 206, 192)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  header: {
    alignItems: "center",
    marginBottom: 50,
  },
  logo: {
    width: 250,
    height: 150,
    marginBottom: 10,
    resizeMode: "contain",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#2b97c5",
    letterSpacing: 1,
  },
  buttonsContainer: {
    width: "100%",
  },
  btn: {
    paddingVertical: 16,
    borderRadius: 30,
    marginVertical: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  studentBtn: {
    backgroundColor: "#2b97c5",
  },
  teacherBtn: {
    backgroundColor: "#35b664",
  },
  btnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold",
    fontSize: 18,
  },
  footer: {
    marginTop: 40,
    color: "#555",
    fontSize: 14,
    textAlign: "center",
  },
});