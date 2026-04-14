// AdminDashboard.js
import React, { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Alert, ActivityIndicator, ScrollView, Image, Modal, Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { signOut } from "firebase/auth";
import { auth, db } from "../../firebase";
import {
  collection, addDoc, doc, serverTimestamp,
  deleteDoc, onSnapshot, query, orderBy, updateDoc, arrayUnion,
  getDocs, where,
} from "firebase/firestore";

const blankQuestion = () => ({
  question: "", options: ["", "", "", ""], answer: 0, type: "multiple_choice",
});

function QuestionForm({ q, qIndex, onUpdateField, onUpdateOption, onAddOption, onRemoveOption, onRemove, showRemove }) {
  return (
    <View style={styles.qFormCard}>
      <View style={styles.qFormHeader}>
        <View style={styles.typeBadge}>
          <Ionicons name="list-outline" size={12} color="#6366f1" />
          <Text style={styles.typeBadgeText}>Multiple Choice · Q{qIndex + 1}</Text>
        </View>
        {showRemove && (
          <TouchableOpacity onPress={onRemove} style={styles.qRemoveBtn}>
            <Ionicons name="trash-outline" size={15} color="#ef4444" />
          </TouchableOpacity>
        )}
      </View>
      <TextInput
        style={styles.modalInput}
        placeholder={`Question ${qIndex + 1}`}
        value={q.question}
        onChangeText={(v) => onUpdateField("question", v)}
        multiline scrollEnabled={false}
      />
      <View style={styles.optionsHeader}>
        <Text style={styles.optionsLabel}>Options — tap ○ to mark correct</Text>
        <TouchableOpacity style={styles.addOptionBtn} onPress={onAddOption}>
          <Ionicons name="add-circle-outline" size={15} color="#6366f1" />
          <Text style={styles.addOptionText}>Add</Text>
        </TouchableOpacity>
      </View>
      {q.options.map((opt, oi) => (
        <View key={oi} style={[styles.optionRow, q.answer === oi && styles.optionRowCorrect]}>
          <TouchableOpacity onPress={() => onUpdateField("answer", oi)} style={{ marginRight: 8 }}>
            <Ionicons name={q.answer === oi ? "checkmark-circle" : "ellipse-outline"} size={20} color={q.answer === oi ? "#22c55e" : "#aaa"} />
          </TouchableOpacity>
          <TextInput style={styles.optionInput} placeholder={`Option ${oi + 1}`} value={opt} onChangeText={(v) => onUpdateOption(oi, v)} />
          <TouchableOpacity onPress={() => onRemoveOption(oi)} style={{ marginLeft: 6 }}>
            <Ionicons name="close-circle-outline" size={18} color="#ef4444" />
          </TouchableOpacity>
        </View>
      ))}
      {q.options[q.answer] ? <Text style={styles.correctHint}>✅ Correct: "{q.options[q.answer]}"</Text> : null}
    </View>
  );
}

export default function AdminDashboard({ navigation }) {
  const [users, setUsers]                         = useState([]);
  const [selectedUsers, setSelectedUsers]         = useState([]);
  const [searchQuery, setSearchQuery]             = useState("");
  const [activeRoleTab, setActiveRoleTab]         = useState("teacher");
  const [loading, setLoading]                     = useState(false);
  const [activeMenu, setActiveMenu]               = useState("home");
  const [quizMap, setQuizMap]                     = useState({});

  // ── Confirm dialog (web-safe replacement for Alert.alert) ──
  const [confirmVisible, setConfirmVisible]       = useState(false);
  const [confirmTitle, setConfirmTitle]           = useState("");
  const [confirmMessage, setConfirmMessage]       = useState("");
  const [confirmAction, setConfirmAction]         = useState(null);

  const showConfirm = (title, message, onConfirm) => {
    setConfirmTitle(title);
    setConfirmMessage(message);
    setConfirmAction(() => onConfirm);
    setConfirmVisible(true);
  };

  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [modalLessonTitle, setModalLessonTitle]     = useState("");
  const [newQuestions, setNewQuestions]             = useState([blankQuestion()]);
  const [existingQuizId, setExistingQuizId]         = useState(null);

  const [addQModalVisible, setAddQModalVisible] = useState(false);
  const [selectedQuiz, setSelectedQuiz]         = useState(null);
  const [editQ, setEditQ]                       = useState(blankQuestion());

  const [lessons, setLessons]                       = useState([]);
  const [lessonModalVisible, setLessonModalVisible] = useState(false);
  const [editingLesson, setEditingLesson]           = useState(null);
  const [lessonCourse, setLessonCourse]             = useState("PATHFIT 1");
  const [lessonTitle, setLessonTitle]               = useState("");
  const [lessonSubtitle, setLessonSubtitle]         = useState("");
  const [lessonIcon, setLessonIcon]                 = useState("book-outline");
  const [lessonIconColor, setLessonIconColor]       = useState("#3b82f6");
  const [lessonColor1, setLessonColor1]             = useState("#c9f7d6");
  const [lessonColor2, setLessonColor2]             = useState("#95e6c0");
  const [lessonModules, setLessonModules]           = useState([]);

  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("email"));
    const unsub = onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      setUsers(list);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "quizzes"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      const map = {};
      snap.forEach((d) => { map[d.data().title] = { id: d.id, ...d.data() }; });
      setQuizMap(map);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = collection(db, "lessons");
    const unsub = onSnapshot(q, (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => {
        if (a.course < b.course) return -1;
        if (a.course > b.course) return 1;
        return (a.order ?? 0) - (b.order ?? 0);
      });
      setLessons(list);
    });
    return () => unsub();
  }, []);

  const deleteUserRecords = async (userId) => {
    // Delete the user document
    await deleteDoc(doc(db, "users", userId));
    // Delete all progress records belonging to this user
    const progressSnap = await getDocs(query(collection(db, "progress"), where("studentId", "==", userId)));
    for (const d of progressSnap.docs) await deleteDoc(d.ref);
  };

  const deleteUser = (user) => {
    showConfirm(
      "Delete User",
      `Remove "${user.name || user.email}" (${user.role})?`,
      async () => {
        try {
          setLoading(true);
          await deleteUserRecords(user.id);
          setSelectedUsers((prev) => prev.filter((id) => id !== user.id));
        } catch (err) { setConfirmVisible(false); }
        finally { setLoading(false); }
      }
    );
  };

  const deleteSelectedUsers = async () => {
    if (!selectedUsers.length) return;
    showConfirm(
      "Confirm Delete",
      `Delete ${selectedUsers.length} account(s)? This cannot be undone.`,
      async () => {
        try {
          setLoading(true);
          for (const id of selectedUsers) await deleteUserRecords(id);
          setSelectedUsers([]);
        } catch (err) { /* silent */ }
        finally { setLoading(false); }
      }
    );
  };

  const handleLogout = async () => { await signOut(auth); navigation.replace("AdminLogin"); };

  const openCreateModal = (lessonTitle) => {
    const existing = quizMap[lessonTitle];
    setModalLessonTitle(lessonTitle);
    if (existing) {
      setNewQuestions(existing.questions?.length ? existing.questions.map((q) => ({ ...q })) : [blankQuestion()]);
      setExistingQuizId(existing.id);
    } else {
      setNewQuestions([blankQuestion()]);
      setExistingQuizId(null);
    }
    setCreateModalVisible(true);
  };

  const deleteQuizForLesson = (lessonTitle) => {
    const quiz = quizMap[lessonTitle];
    if (!quiz) return;
    showConfirm(
      "Delete Quiz",
      `Delete quiz for "${lessonTitle}"?`,
      async () => { await deleteDoc(doc(db, "quizzes", quiz.id)); }
    );
  };

  const updateNewQ = (qi, field, val) =>
    setNewQuestions((prev) => prev.map((q, i) => i === qi ? { ...q, [field]: val } : q));

  const updateNewQOption = (qi, oi, val) =>
    setNewQuestions((prev) => prev.map((q, i) => {
      if (i !== qi) return q;
      const opts = [...q.options]; opts[oi] = val; return { ...q, options: opts };
    }));

  const addOptionToNewQ = (qi) =>
    setNewQuestions((prev) => prev.map((q, i) => {
      if (i !== qi || q.options.length >= 6) return q;
      return { ...q, options: [...q.options, ""] };
    }));

  const removeOptionFromNewQ = (qi, oi) =>
    setNewQuestions((prev) => prev.map((q, i) => {
      if (i !== qi || q.options.length <= 2) return q;
      const opts = q.options.filter((_, idx) => idx !== oi);
      return { ...q, options: opts, answer: q.answer >= opts.length ? opts.length - 1 : q.answer };
    }));

  const addNewQuestion = () => setNewQuestions((prev) => [...prev, blankQuestion()]);

  const removeNewQuestion = (qi) => {
    if (newQuestions.length === 1) { Alert.alert("", "At least 1 question required."); return; }
    setNewQuestions((prev) => prev.filter((_, i) => i !== qi));
  };

  const saveQuiz = async () => {
    if (!modalLessonTitle) return;
    for (let i = 0; i < newQuestions.length; i++) {
      const q = newQuestions[i];
      if (!q.question.trim()) { Alert.alert("Error", `Question ${i + 1} is empty`); return; }
      if (q.options.some((o) => !o.trim())) { Alert.alert("Error", `Fill all options for question ${i + 1}`); return; }
    }
    const payload = {
      title: modalLessonTitle,
      questions: newQuestions.map((q) => ({
        question: q.question.trim(), options: q.options.map((o) => o.trim()),
        answer: q.answer, type: "multiple_choice",
      })),
    };
    try {
      setLoading(true);
      if (existingQuizId) {
        await updateDoc(doc(db, "quizzes", existingQuizId), { questions: payload.questions });
      } else {
        await addDoc(collection(db, "quizzes"), { ...payload, createdAt: serverTimestamp() });
      }
      setLoading(false);
      setCreateModalVisible(false);
      Alert.alert("Saved", `Quiz for "${modalLessonTitle}" saved (${newQuestions.length} questions).`);
    } catch (err) {
      setLoading(false);
      Alert.alert("Error", err.message);
    }
  };

  const openAddQ = (quiz) => { setSelectedQuiz(quiz); setEditQ(blankQuestion()); setAddQModalVisible(true); };

  const updateEditQOption = (oi, val) =>
    setEditQ((prev) => { const opts = [...prev.options]; opts[oi] = val; return { ...prev, options: opts }; });

  const addEditQOption = () => {
    if (editQ.options.length >= 6) return;
    setEditQ((prev) => ({ ...prev, options: [...prev.options, ""] }));
  };

  const removeEditQOption = (oi) => {
    if (editQ.options.length <= 2) return;
    const opts = editQ.options.filter((_, i) => i !== oi);
    setEditQ((prev) => ({ ...prev, options: opts, answer: prev.answer >= opts.length ? opts.length - 1 : prev.answer }));
  };

  const saveAddQ = async () => {
    if (!editQ.question.trim()) { Alert.alert("Error", "Enter a question"); return; }
    if (editQ.options.some((o) => !o.trim())) { Alert.alert("Error", "Fill all options"); return; }
    try {
      setLoading(true);
      await updateDoc(doc(db, "quizzes", selectedQuiz.id), {
        questions: arrayUnion({ ...editQ, question: editQ.question.trim(), options: editQ.options.map((o) => o.trim()) }),
      });
      setLoading(false);
      setAddQModalVisible(false);
      Alert.alert("Success", "Question added");
    } catch (err) {
      setLoading(false);
      Alert.alert("Error", err.message);
    }
  };

  const resolveMediaUrl = (url) => {
    const trimmed = url.trim();
    const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch) return `https://drive.google.com/uc?export=view&id=${driveMatch[1]}`;
    const driveOpen = trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
    if (driveOpen) return `https://drive.google.com/uc?export=view&id=${driveOpen[1]}`;
    return trimmed;
  };

  const openNewLesson = (slot) => {
    const existing = lessons.find((l) => l.title === slot.title);
    if (existing) { openEditLesson(existing); return; }
    setEditingLesson(null);
    setLessonCourse(slot._course);
    setLessonTitle(slot.title); setLessonSubtitle(slot.subtitle);
    setLessonIcon(slot.icon); setLessonIconColor(slot.iconColor);
    setLessonColor1(slot.colors[0]); setLessonColor2(slot.colors[1]);
    setLessonModules([]);
    setLessonModalVisible(true);
  };

  const openEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setLessonCourse(lesson.course || "PATHFIT 1");
    setLessonTitle(lesson.title || ""); setLessonSubtitle(lesson.subtitle || "");
    setLessonIcon(lesson.icon || "book-outline"); setLessonIconColor(lesson.iconColor || "#3b82f6");
    setLessonColor1(lesson.colors?.[0] || "#c9f7d6"); setLessonColor2(lesson.colors?.[1] || "#95e6c0");
    setLessonModules(lesson.modules ? [...lesson.modules] : []);
    setLessonModalVisible(true);
  };

  const saveLesson = async () => {
    if (!lessonTitle.trim()) { Alert.alert("Error", "Enter a lesson title"); return; }
    const courseList = lessons.filter((l) => l.course === lessonCourse);
    const payload = {
      course: lessonCourse, title: lessonTitle.trim(), subtitle: lessonSubtitle.trim(),
      icon: lessonIcon.trim() || "book-outline", iconColor: lessonIconColor.trim() || "#3b82f6",
      colors: [lessonColor1.trim() || "#c9f7d6", lessonColor2.trim() || "#95e6c0"],
      modules: lessonModules,
      order: editingLesson ? editingLesson.order : courseList.length,
      updatedAt: serverTimestamp(),
    };
    try {
      setLoading(true);
      if (editingLesson) {
        await updateDoc(doc(db, "lessons", editingLesson.id), payload);
      } else {
        await addDoc(collection(db, "lessons"), { ...payload, createdAt: serverTimestamp() });
      }
      setLessonModalVisible(false);
      Alert.alert("Saved", `Lesson "${payload.title}" saved.`);
    } catch (err) { Alert.alert("Error", err.message); }
    finally { setLoading(false); }
  };

  const deleteLesson = (lesson) => {
    if (!lesson?.id) return;
    showConfirm(
      "Delete Lesson",
      `Delete "${lesson.title}"? This cannot be undone.`,
      async () => {
        try {
          await deleteDoc(doc(db, "lessons", lesson.id));
          const quiz = quizMap[lesson.title];
          if (quiz?.id) await deleteDoc(doc(db, "quizzes", quiz.id));
        } catch (err) {
          setConfirmVisible(false);
        }
      }
    );
  };

  // ── Stats for header ─────────────────────────────────────────────
  const teacherCount = users.filter((u) => u.role === "teacher").length;
  const studentCount = users.filter((u) => u.role === "student").length;
  const readyLessons = lessons.length;
  const readyQuizzes = Object.keys(quizMap).length;

  // Group lessons by course for dynamic rendering
  const lessonsByCourse = lessons.reduce((acc, l) => {
    const c = l.course || "Other";
    if (!acc[c]) acc[c] = [];
    acc[c].push(l);
    return acc;
  }, {});
  const courseList = Object.keys(lessonsByCourse).sort();

  const NAV_ITEMS = [
    { key: "home",          icon: "home-outline",        label: "Home",    color: "#10b981" },
    { key: "manageUsers",   icon: "people-outline",      label: "Users",   color: "#6366f1" },
    { key: "manageLessons", icon: "layers-outline",      label: "Lessons", color: "#0ea5e9" },
    { key: "manageQuizzes", icon: "help-circle-outline", label: "Quizzes", color: "#f59e0b" },
  ];

  return (
    <View style={styles.root}>
      {/* ── Sidebar ── */}
      <View style={styles.sidebar}>
        <View style={styles.sidebarTop}>
          <View style={styles.brandRow}>
            <Image source={require("../../assets/pathfit-logo.png")} style={styles.brandLogo} resizeMode="contain" />
            <View>
              <Text style={styles.brandName}>PathFit</Text>
              <Text style={styles.brandRole}>Admin Panel</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {NAV_ITEMS.map(({ key, icon, label, color }) => {
            const active = activeMenu === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.navItem, active && { backgroundColor: color + "18" }]}
                onPress={() => setActiveMenu(key)}
              >
                <View style={[styles.navIconWrap, active && { backgroundColor: color }]}>
                  <Ionicons name={icon} size={18} color={active ? "#fff" : "#94a3b8"} />
                </View>
                <Text style={[styles.navLabel, active && { color, fontWeight: "700" }]}>{label}</Text>
                {active && <View style={[styles.navActivePill, { backgroundColor: color }]} />}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* ── Main area ── */}
      <View style={styles.main}>
        {/* Top header bar */}
        <View style={styles.topBar}>
          <View>
            <Text style={styles.topBarTitle}>
              {activeMenu === "home" ? "Dashboard" : activeMenu === "manageUsers" ? "User Management" : activeMenu === "manageLessons" ? "Lesson Management" : "Quiz Management"}
            </Text>
            <Text style={styles.topBarSub}>
              {activeMenu === "home"
                ? "Welcome back, Admin"
                : activeMenu === "manageUsers"
                ? `${teacherCount} teachers · ${studentCount} students`
                : activeMenu === "manageLessons"
                ? `${readyLessons} lesson${readyLessons !== 1 ? "s" : ""} total`
                : `${readyQuizzes} quiz${readyQuizzes !== 1 ? "zes" : ""} ready`}
            </Text>
          </View>
          <View style={styles.adminBadge}>
            <Ionicons name="shield-checkmark" size={14} color="#6366f1" />
            <Text style={styles.adminBadgeText}>Administrator</Text>
          </View>
        </View>

        {/* Stats row */}
        {activeMenu === "manageUsers" && (
          <View style={styles.statsRow}>
            {[
              { label: "Teachers", value: teacherCount, icon: "school-outline",   color: "#6366f1", bg: "#eef2ff" },
              { label: "Students", value: studentCount, icon: "person-outline",    color: "#0ea5e9", bg: "#e0f2fe" },
            ].map(({ label, value, icon, color, bg }) => (
              <View key={label} style={[styles.statCard, { backgroundColor: bg }]}>
                <View style={[styles.statIconWrap, { backgroundColor: color }]}>
                  <Ionicons name={icon} size={18} color="#fff" />
                </View>
                <Text style={[styles.statValue, { color }]}>{value}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>
            ))}
          </View>
        )}

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" nestedScrollEnabled={true}>

          {/* ── Home ── */}
          {activeMenu === "home" && (
            <View>
              {/* Welcome banner */}
              <View style={styles.homeBanner}>
                <View style={styles.homeBannerLeft}>
                  <Text style={styles.homeBannerGreeting}>Good day, Admin 👋</Text>
                  <Text style={styles.homeBannerTitle}>PathFit Admin Panel</Text>
                  <Text style={styles.homeBannerSub}>Manage your courses, users, and quizzes from one place.</Text>
                </View>
                <Image source={require("../../assets/pathfit-logo.png")} style={styles.homeBannerLogo} resizeMode="contain" />
              </View>

              {/* Overview stats */}
              <Text style={styles.homeSection}>Overview</Text>
              <View style={styles.homeStatsGrid}>
                {[
                  { label: "Teachers",      value: teacherCount,  icon: "school-outline",          color: "#6366f1", bg: "#eef2ff" },
                  { label: "Students",      value: studentCount,  icon: "person-outline",           color: "#0ea5e9", bg: "#e0f2fe" },
                  { label: "Lessons", value: readyLessons, icon: "layers-outline", color: "#10b981", bg: "#ecfdf5" },
                  { label: "Quizzes", value: readyQuizzes, icon: "help-circle-outline", color: "#f59e0b", bg: "#fffbeb" },
                ].map(({ label, value, icon, color, bg }) => (
                  <View key={label} style={[styles.homeStatCard, { backgroundColor: bg }]}>
                    <View style={[styles.homeStatIcon, { backgroundColor: color }]}>
                      <Ionicons name={icon} size={20} color="#fff" />
                    </View>
                    <Text style={[styles.homeStatValue, { color }]}>{value}</Text>
                    <Text style={styles.homeStatLabel}>{label}</Text>
                  </View>
                ))}
              </View>

              {/* Quick actions */}
              <Text style={styles.homeSection}>Quick Actions</Text>
              <View style={styles.homeActionsGrid}>
                {[
                  { label: "Manage Users",   icon: "people-outline",      color: "#6366f1", bg: "#eef2ff",  menu: "manageUsers"   },
                  { label: "Manage Lessons", icon: "layers-outline",      color: "#0ea5e9", bg: "#e0f2fe",  menu: "manageLessons" },
                  { label: "Manage Quizzes", icon: "help-circle-outline", color: "#f59e0b", bg: "#fffbeb",  menu: "manageQuizzes" },
                ].map(({ label, icon, color, bg, menu }) => (
                  <TouchableOpacity
                    key={menu}
                    style={[styles.homeActionCard, { backgroundColor: bg, borderColor: color + "30" }]}
                    onPress={() => setActiveMenu(menu)}
                  >
                    <View style={[styles.homeActionIcon, { backgroundColor: color }]}>
                      <Ionicons name={icon} size={22} color="#fff" />
                    </View>
                    <Text style={[styles.homeActionLabel, { color }]}>{label}</Text>
                    <Ionicons name="arrow-forward-outline" size={14} color={color} style={{ marginTop: 4 }} />
                  </TouchableOpacity>
                ))}
              </View>

              {/* Course progress */}
              <Text style={styles.homeSection}>Course Progress</Text>
              {courseList.length === 0 ? (
                <View style={styles.progressCard}>
                  <Text style={{ color: "#94a3b8", fontSize: 13, textAlign: "center", padding: 16 }}>No lessons added yet</Text>
                </View>
              ) : courseList.map((course) => {
                const courseLessons = lessonsByCourse[course] || [];
                const courseColors = { "PATHFIT 1": "#1d4ed8", "PATHFIT 2": "#0891b2" };
                const courseColor = courseColors[course] || "#7c3aed";
                const courseIcons = { "PATHFIT 1": "barbell-outline", "PATHFIT 2": "body-outline" };
                const courseIcon = courseIcons[course] || "layers-outline";
                const quizzesDone = courseLessons.filter(l => !!quizMap[l.title]).length;
                const lessonPct = 100; // all Firestore lessons are "ready"
                const quizPct = courseLessons.length > 0 ? Math.round((quizzesDone / courseLessons.length) * 100) : 0;
                return (
                  <View key={course} style={styles.progressCard}>
                    <View style={styles.progressCardHeader}>
                      <View style={[styles.progressCourseIcon, { backgroundColor: courseColor }]}>
                        <Ionicons name={courseIcon} size={16} color="#fff" />
                      </View>
                      <Text style={styles.progressCourseTitle}>{course}</Text>
                      <Text style={[styles.progressCoursePct, { color: courseColor }]}>{courseLessons.length} lessons</Text>
                    </View>
                    <View style={styles.progressRow}>
                      <Text style={styles.progressRowLabel}>Quizzes</Text>
                      <View style={styles.progressBarBg}>
                        <View style={[styles.progressBarFill, { width: `${quizPct}%`, backgroundColor: "#f59e0b" }]} />
                      </View>
                      <Text style={styles.progressRowCount}>{quizzesDone}/{courseLessons.length}</Text>
                    </View>
                  </View>
                );
              })}

              {/* Recent users */}
              <Text style={styles.homeSection}>Recent Users</Text>
              <View style={styles.recentUsersCard}>
                {users.slice(0, 5).length === 0 ? (
                  <Text style={styles.recentEmpty}>No users yet</Text>
                ) : (
                  users.slice(-5).reverse().map((u) => {
                    const roleColors = {
                      teacher: { dot: "#6366f1", bg: "#eef2ff" },
                      student: { dot: "#0ea5e9", bg: "#e0f2fe" },
                      admin:   { dot: "#7c3aed", bg: "#f5f3ff" },
                    };
                    const rc = roleColors[u.role] || roleColors.student;
                    return (
                      <View key={u.id} style={styles.recentUserRow}>
                        <View style={[styles.recentAvatar, { backgroundColor: rc.bg }]}>
                          <Text style={[styles.recentAvatarText, { color: rc.dot }]}>
                            {(u.name || u.email || "?")[0].toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.recentName}>{u.name || "No Name"}</Text>
                          <Text style={styles.recentEmail}>{u.email}</Text>
                        </View>
                        <View style={[styles.recentRolePill, { backgroundColor: rc.bg }]}>
                          <Text style={[styles.recentRoleText, { color: rc.dot }]}>{u.role}</Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </View>
          )}

          {/* ── Manage Users ── */}
          {activeMenu === "manageUsers" && (
            <View>
              {/* Role tabs */}
              <View style={styles.tabBar}>
                {[
                  { key: "teacher", label: "Teachers", icon: "school-outline", color: "#6366f1" },
                  { key: "student", label: "Students", icon: "person-outline",  color: "#0ea5e9" },
                ].map(({ key, label, icon, color }) => {
                  const count = users.filter((u) => u.role === key).length;
                  const active = activeRoleTab === key;
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[styles.tab, active && { borderBottomColor: color, borderBottomWidth: 2.5 }]}
                      onPress={() => { setActiveRoleTab(key); setSelectedUsers([]); setSearchQuery(""); }}
                    >
                      <Ionicons name={icon} size={15} color={active ? color : "#94a3b8"} />
                      <Text style={[styles.tabText, active && { color }]}>{label}</Text>
                      <View style={[styles.tabBadge, { backgroundColor: active ? color : "#e2e8f0" }]}>
                        <Text style={[styles.tabBadgeText, { color: active ? "#fff" : "#64748b" }]}>{count}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Search + bulk actions */}
              <View style={styles.toolRow}>
                <View style={styles.searchBox}>
                  <Ionicons name="search-outline" size={16} color="#94a3b8" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder={`Search ${activeRoleTab}s...`}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#94a3b8"
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery("")}>
                      <Ionicons name="close-circle" size={16} color="#94a3b8" />
                    </TouchableOpacity>
                  )}
                </View>
                {selectedUsers.length > 0 && (
                  <TouchableOpacity style={styles.dangerBtn} onPress={deleteSelectedUsers}>
                    {loading
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <><Ionicons name="trash-outline" size={15} color="#fff" /><Text style={styles.dangerBtnText}>Delete ({selectedUsers.length})</Text></>
                    }
                  </TouchableOpacity>
                )}
              </View>

              {/* Select all row */}
              {activeRoleTab !== "admin" && (() => {
                const roleUsers = users.filter((u) => u.role === activeRoleTab &&
                  (u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                   u.name?.toLowerCase().includes(searchQuery.toLowerCase())));
                const allSelected = roleUsers.length > 0 && roleUsers.every((u) => selectedUsers.includes(u.id));
                return (
                  <TouchableOpacity
                    style={styles.selectAllRow}
                    onPress={() => {
                      const ids = roleUsers.map((u) => u.id);
                      if (allSelected) setSelectedUsers((prev) => prev.filter((id) => !ids.includes(id)));
                      else setSelectedUsers((prev) => [...new Set([...prev, ...ids])]);
                    }}
                  >
                    <Ionicons name={allSelected ? "checkbox" : "square-outline"} size={17} color={allSelected ? "#6366f1" : "#94a3b8"} />
                    <Text style={styles.selectAllText}>{allSelected ? "Deselect All" : "Select All"}</Text>
                  </TouchableOpacity>
                );
              })()}

              {/* User list */}
              {(() => {
                const roleUsers = users.filter((u) => u.role === activeRoleTab &&
                  (u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                   u.name?.toLowerCase().includes(searchQuery.toLowerCase())));

                if (roleUsers.length === 0)
                  return (
                    <View style={styles.emptyState}>
                      <View style={styles.emptyIconWrap}>
                        <Ionicons name="people-outline" size={32} color="#94a3b8" />
                      </View>
                      <Text style={styles.emptyTitle}>No {activeRoleTab}s found</Text>
                      <Text style={styles.emptySub}>Try adjusting your search</Text>
                    </View>
                  );

                const roleColors = {
                  teacher: { bg: "#eef2ff", dot: "#6366f1", label: "Teacher" },
                  student: { bg: "#e0f2fe", dot: "#0ea5e9", label: "Student" },
                  admin:   { bg: "#f5f3ff", dot: "#7c3aed", label: "Admin"   },
                };

                return roleUsers.map((item) => {
                  const selected = selectedUsers.includes(item.id);
                  const isAdmin = activeRoleTab === "admin";
                  const rc = roleColors[item.role] || roleColors.student;
                  return (
                    <View key={item.id} style={[styles.userCard, selected && styles.userCardSelected]}>
                      <TouchableOpacity
                        style={{ flexDirection: "row", alignItems: "center", flex: 1, gap: 12 }}
                        onPress={() => {
                          if (isAdmin) return;
                          setSelectedUsers((prev) =>
                            prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                          );
                        }}
                        activeOpacity={isAdmin ? 1 : 0.7}
                      >
                        <View style={[styles.avatar, { backgroundColor: rc.bg }]}>
                          <Text style={[styles.avatarText, { color: rc.dot }]}>
                            {(item.name || item.email || "?")[0].toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.userName}>{item.name || "No Name"}</Text>
                          <Text style={styles.userEmail}>{item.email}</Text>
                          {item.course && <Text style={styles.userMeta}>Course: {item.course}</Text>}
                          {item.section && <Text style={styles.userMeta}>Section: {item.section}</Text>}
                        </View>
                        <View style={{ alignItems: "flex-end", gap: 6 }}>
                          <View style={[styles.rolePill, { backgroundColor: rc.bg }]}>
                            <View style={[styles.roleDot, { backgroundColor: rc.dot }]} />
                            <Text style={[styles.rolePillText, { color: rc.dot }]}>{rc.label}</Text>
                          </View>
                          {!isAdmin && (
                            <Ionicons name={selected ? "checkmark-circle" : "ellipse-outline"} size={20} color={selected ? "#6366f1" : "#cbd5e1"} />
                          )}
                        </View>
                      </TouchableOpacity>
                      {!isAdmin && (
                        <TouchableOpacity style={styles.deleteIconBtn} onPress={() => deleteUser(item)}>
                          <Ionicons name="trash-outline" size={15} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                });
              })()}
            </View>
          )}

          {/* ── Manage Lessons ── */}
          {activeMenu === "manageLessons" && (
            <View>
              {/* Add New Lesson button */}
              <TouchableOpacity
                style={styles.addNewLessonBtn}
                onPress={() => {
                  setEditingLesson(null);
                  setLessonCourse("PATHFIT 1");
                  setLessonTitle(""); setLessonSubtitle("");
                  setLessonIcon("book-outline"); setLessonIconColor("#3b82f6");
                  setLessonColor1("#c9f7d6"); setLessonColor2("#95e6c0");
                  setLessonModules([]);
                  setLessonModalVisible(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={18} color="#fff" />
                <Text style={styles.addNewLessonBtnText}>Add New Lesson</Text>
              </TouchableOpacity>

              {lessons.length === 0 && (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconWrap}>
                    <Ionicons name="layers-outline" size={32} color="#94a3b8" />
                  </View>
                  <Text style={styles.emptyTitle}>No lessons yet</Text>
                  <Text style={styles.emptySub}>Tap "Add New Lesson" to get started</Text>
                </View>
              )}

              {/* Two-column layout: PATHFIT 1 left, PATHFIT 2 right */}
              <View style={styles.coursesColumnsRow}>
                {["PATHFIT 1", "PATHFIT 2"].map((course) => {
                  const courseLessons = lessonsByCourse[course] || [];
                  const courseColors = { "PATHFIT 1": "#0053a1ff", "PATHFIT 2": "#0891b2" };
                  const courseColor = courseColors[course] || "#7c3aed";
                  const courseIcons = { "PATHFIT 1": "barbell-outline", "PATHFIT 2": "body-outline" };
                  const courseIcon = courseIcons[course] || "layers-outline";
                  return (
                    <View key={course} style={[styles.courseBlock, styles.courseBlockColumn]}>
                      <View style={[styles.courseHeader, { backgroundColor: courseColor }]}>
                        <View style={styles.courseHeaderLeft}>
                          <View style={styles.courseIconWrap}>
                            <Ionicons name={courseIcon} size={18} color={courseColor} />
                          </View>
                          <View>
                            <Text style={styles.courseTitle}>{course}</Text>
                            <Text style={styles.courseSub}>{courseLessons.length} lesson{courseLessons.length !== 1 ? "s" : ""}</Text>
                          </View>
                        </View>
                        <View style={styles.coursePill}>
                          <Text style={styles.coursePillText}>{courseLessons.length} ready</Text>
                        </View>
                      </View>

                      {courseLessons.length === 0 && (
                        <View style={styles.columnEmptyState}>
                          <Ionicons name="layers-outline" size={24} color="#cbd5e1" />
                          <Text style={styles.columnEmptyText}>No lessons yet</Text>
                        </View>
                      )}

                      {courseLessons.map((lesson, idx) => {
                        const moduleCount = lesson.modules?.length || 0;
                        return (
                          <View key={lesson.id} style={styles.lessonRow}>
                            <View style={[styles.lessonAccent, { backgroundColor: lesson.colors?.[0] || "#e0e7ff" }]}>
                              <Ionicons name={lesson.icon || "book-outline"} size={20} color={lesson.iconColor || "#6366f1"} />
                            </View>
                            <View style={styles.lessonInfo}>
                              <Text style={styles.lessonNum}>LESSON {idx + 1}</Text>
                              <Text style={styles.lessonTitle} numberOfLines={1}>{lesson.title}</Text>
                              <Text style={styles.lessonSub}>{lesson.subtitle || ""}</Text>
                              <View style={styles.statusRow}>
                                <View style={[styles.statusDot, { backgroundColor: moduleCount > 0 ? "#22c55e" : "#f59e0b" }]} />
                                <Text style={[styles.statusText, { color: moduleCount > 0 ? "#22c55e" : "#f59e0b" }]}>
                                  {moduleCount > 0 ? `${moduleCount} module${moduleCount !== 1 ? "s" : ""}` : "No content yet"}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.actionGroup}>
                              <TouchableOpacity
                                style={[styles.actionBtn, styles.actionBtnEdit]}
                                onPress={() => openEditLesson(lesson)}
                                activeOpacity={0.7}
                              >
                                <Ionicons name="create-outline" size={14} color="#fff" />
                                <Text style={styles.actionBtnText}>Edit</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.iconBtn}
                                onPress={() => navigation.navigate("LessonScreen", { lessonId: lesson.id, lessonTitle: lesson.title, userRole: "admin" })}
                                activeOpacity={0.7}
                              >
                                <Ionicons name="eye-outline" size={16} color="#0ea5e9" />
                              </TouchableOpacity>
                              <Pressable
                                style={[styles.iconBtn, styles.iconBtnDanger]}
                                onPress={() => deleteLesson(lesson)}
                                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                              >
                                <Ionicons name="trash-outline" size={16} color="#ef4444" />
                              </Pressable>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ── Manage Quizzes ── */}
          {activeMenu === "manageQuizzes" && (
            <View>
              {lessons.length === 0 && (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconWrap}>
                    <Ionicons name="help-circle-outline" size={32} color="#94a3b8" />
                  </View>
                  <Text style={styles.emptyTitle}>No lessons yet</Text>
                  <Text style={styles.emptySub}>Add lessons first, then create quizzes for them</Text>
                </View>
              )}
              {/* Two-column layout: PATHFIT 1 left, PATHFIT 2 right */}
              <View style={styles.coursesColumnsRow}>
                {["PATHFIT 1", "PATHFIT 2"].map((course) => {
                  const courseLessons = lessonsByCourse[course] || [];
                  const courseColors = { "PATHFIT 1": "#0053a1ff", "PATHFIT 2": "#0891b2" };
                  const courseColor = courseColors[course] || "#7c3aed";
                  const courseIcons = { "PATHFIT 1": "barbell-outline", "PATHFIT 2": "body-outline" };
                  const courseIcon = courseIcons[course] || "layers-outline";
                  const quizCount = courseLessons.filter(l => !!quizMap[l.title]).length;
                  return (
                    <View key={course} style={[styles.courseBlock, styles.courseBlockColumn]}>
                      <View style={[styles.courseHeader, { backgroundColor: courseColor }]}>
                        <View style={styles.courseHeaderLeft}>
                          <View style={styles.courseIconWrap}>
                            <Ionicons name={courseIcon} size={18} color={courseColor} />
                          </View>
                          <View>
                            <Text style={styles.courseTitle}>{course}</Text>
                            <Text style={styles.courseSub}>{courseLessons.length} lesson{courseLessons.length !== 1 ? "s" : ""}</Text>
                          </View>
                        </View>
                        <View style={styles.coursePill}>
                          <Text style={styles.coursePillText}>{quizCount}/{courseLessons.length} quizzes</Text>
                        </View>
                      </View>

                      {courseLessons.length === 0 && (
                        <View style={styles.columnEmptyState}>
                          <Ionicons name="help-circle-outline" size={24} color="#cbd5e1" />
                          <Text style={styles.columnEmptyText}>No lessons yet</Text>
                        </View>
                      )}

                      {courseLessons.map((lesson, idx) => {
                        const quiz = quizMap[lesson.title];
                        const hasQuiz = !!quiz;
                        const qCount = quiz?.questions?.length || 0;
                        return (
                          <View key={lesson.id} style={styles.lessonRow}>
                            <View style={[styles.lessonAccent, { backgroundColor: lesson.colors?.[0] || "#e0e7ff" }]}>
                              <Ionicons name={lesson.icon || "book-outline"} size={20} color={lesson.iconColor || "#6366f1"} />
                            </View>
                            <View style={styles.lessonInfo}>
                              <Text style={styles.lessonNum}>LESSON {idx + 1}</Text>
                              <Text style={styles.lessonTitle} numberOfLines={1}>{lesson.title}</Text>
                              <Text style={styles.lessonSub}>{lesson.subtitle || ""}</Text>
                              <View style={styles.statusRow}>
                                <View style={[styles.statusDot, { backgroundColor: hasQuiz ? "#22c55e" : "#f59e0b" }]} />
                                <Text style={[styles.statusText, { color: hasQuiz ? "#22c55e" : "#f59e0b" }]}>
                                  {hasQuiz ? `${qCount} question${qCount !== 1 ? "s" : ""}` : "No quiz yet"}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.actionGroup}>
                              <TouchableOpacity
                                style={[styles.actionBtn, hasQuiz ? styles.actionBtnEdit : styles.actionBtnAdd]}
                                onPress={() => openCreateModal(lesson.title)}
                              >
                                <Ionicons name={hasQuiz ? "create-outline" : "add-outline"} size={14} color="#fff" />
                                <Text style={styles.actionBtnText}>{hasQuiz ? "Edit" : "Add"}</Text>
                              </TouchableOpacity>
                              {hasQuiz && (
                                <TouchableOpacity style={[styles.iconBtn, { backgroundColor: "#dcfce7" }]} onPress={() => openAddQ(quiz)}>
                                  <Ionicons name="add-outline" size={16} color="#16a34a" />
                                </TouchableOpacity>
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>

      {/* ══ CONFIRM DIALOG (web-safe) ══ */}
      <Modal visible={confirmVisible} transparent animationType="fade">
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmIconWrap}>
              <Ionicons name="warning-outline" size={28} color="#ef4444" />
            </View>
            <Text style={styles.confirmTitle}>{confirmTitle}</Text>
            <Text style={styles.confirmMessage}>{confirmMessage}</Text>
            <View style={styles.confirmBtns}>
              <TouchableOpacity
                style={styles.confirmCancel}
                onPress={() => setConfirmVisible(false)}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmDelete}
                onPress={async () => {
                  setConfirmVisible(false);
                  if (confirmAction) await confirmAction();
                }}
              >
                <Ionicons name="trash-outline" size={15} color="#fff" />
                <Text style={styles.confirmDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ══ LESSON EDITOR MODAL ══ */}
      <Modal visible={lessonModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.lessonEditorSheet}>
            {/* Header */}
            <View style={styles.lessonEditorHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.modalTitle}>{editingLesson ? "Edit Lesson" : "Add Lesson"}</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>{lessonTitle || "New Lesson"}</Text>
              </View>

              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setLessonModalVisible(false)}>
                <Ionicons name="close" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Course picker */}
              <View style={styles.coursePickerRow}>
                <Text style={styles.fieldLabel}>Course</Text>
                <View style={styles.coursePickerBtns}>
                  {["PATHFIT 1", "PATHFIT 2"].map((c) => {
                    const active = lessonCourse === c;
                    return (
                      <TouchableOpacity
                        key={c}
                        style={[styles.coursePickerBtn, active && styles.coursePickerBtnActive]}
                        onPress={() => setLessonCourse(c)}
                      >
                        <Text style={[styles.coursePickerBtnText, active && styles.coursePickerBtnTextActive]}>{c}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Lesson title input */}
              <View style={styles.lessonTitleRow}>
                <Ionicons name="layers-outline" size={16} color="#6366f1" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.lessonTitleInput}
                  value={lessonTitle}
                  onChangeText={setLessonTitle}
                  placeholder="Lesson title..."
                  placeholderTextColor="#c0c8d8"
                />
              </View>

              {/* Lesson description / subtitle */}
              <View style={[styles.lessonTitleRow, { marginBottom: 14 }]}>
                <Ionicons name="text-outline" size={16} color="#94a3b8" style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.lessonTitleInput, { fontWeight: "400", fontSize: 13, color: "#475569" }]}
                  value={lessonSubtitle}
                  onChangeText={setLessonSubtitle}
                  placeholder="Short description (optional)..."
                  placeholderTextColor="#c0c8d8"
                  multiline
                />
              </View>

              {/* Icon picker */}
              <Text style={styles.fieldLabel}>Icon</Text>
              <View style={styles.hScrollWrapper}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  directionalLockEnabled={true}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 2, paddingBottom: 6 }}
                >
                  {[
                    { name: "book-outline",       label: "Book"      },
                    { name: "barbell-outline",    label: "Barbell"   },
                    { name: "body-outline",       label: "Body"      },
                    { name: "fitness-outline",    label: "Fitness"   },
                    { name: "heart-outline",      label: "Health"    },
                    { name: "walk-outline",       label: "Walk"      },
                    { name: "bicycle-outline",    label: "Bike"      },
                    { name: "football-outline",   label: "Sport"     },
                    { name: "flame-outline",      label: "Flame"     },
                    { name: "trophy-outline",     label: "Trophy"    },
                    { name: "ribbon-outline",     label: "Ribbon"    },
                    { name: "star-outline",       label: "Star"      },
                    { name: "flash-outline",      label: "Flash"     },
                    { name: "leaf-outline",       label: "Leaf"      },
                    { name: "medkit-outline",     label: "Medkit"    },
                    { name: "nutrition-outline",  label: "Nutrition" },
                    { name: "pulse-outline",      label: "Pulse"     },
                    { name: "shield-outline",     label: "Shield"    },
                    { name: "layers-outline",     label: "Layers"    },
                    { name: "school-outline",     label: "School"    },
                    { name: "basketball-outline", label: "Basketball"},
                    { name: "tennisball-outline", label: "Tennis"    },
                    { name: "water-outline",      label: "Water"     },
                    { name: "sunny-outline",      label: "Outdoor"   },
                    { name: "stopwatch-outline",  label: "Timer"     },
                  ].map(({ name, label }) => {
                    const active = lessonIcon === name;
                    return (
                      <TouchableOpacity
                        key={name}
                        onPress={() => setLessonIcon(name)}
                        style={[styles.iconPickerItem, active && { borderColor: lessonIconColor, backgroundColor: lessonIconColor + "18" }]}
                      >
                        <Ionicons name={name} size={22} color={active ? lessonIconColor : "#94a3b8"} />
                        <Text style={[styles.iconPickerLabel, active && { color: lessonIconColor }]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Icon color picker */}
              <Text style={styles.fieldLabel}>Icon Color</Text>
              <View style={styles.hScrollWrapper}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  directionalLockEnabled={true}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 2, paddingBottom: 6, alignItems: "center" }}
                >
                  {[
                    { hex: "#3b82f6", label: "Blue"    },
                    { hex: "#6366f1", label: "Indigo"  },
                    { hex: "#8b5cf6", label: "Violet"  },
                    { hex: "#ec4899", label: "Pink"    },
                    { hex: "#ef4444", label: "Red"     },
                    { hex: "#f97316", label: "Orange"  },
                    { hex: "#f59e0b", label: "Amber"   },
                    { hex: "#22c55e", label: "Green"   },
                    { hex: "#10b981", label: "Emerald" },
                    { hex: "#0ea5e9", label: "Sky"     },
                    { hex: "#14b8a6", label: "Teal"    },
                    { hex: "#64748b", label: "Slate"   },
                    { hex: "#0f172a", label: "Dark"    },
                  ].map(({ hex, label }) => {
                    const active = lessonIconColor === hex;
                    return (
                      <TouchableOpacity
                        key={hex}
                        onPress={() => setLessonIconColor(hex)}
                        style={styles.colorPickerItem}
                      >
                        <View style={[styles.colorDot, { backgroundColor: hex }, active && styles.colorDotActive]}>
                          {active && <Ionicons name="checkmark" size={14} color="#fff" />}
                        </View>
                        <Text style={[styles.iconPickerLabel, active && { color: hex, fontWeight: "800" }]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Card background color picker */}
              <Text style={styles.fieldLabel}>Card Background</Text>
              <View style={styles.hScrollWrapper}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  directionalLockEnabled={true}
                  contentContainerStyle={{ gap: 8, paddingHorizontal: 2, paddingBottom: 6, alignItems: "center" }}
                >
                  {[
                    { c1: "#c9f7d6", c2: "#95e6c0", label: "Mint"    },
                    { c1: "#dbeafe", c2: "#bfdbfe", label: "Blue"    },
                    { c1: "#ede9fe", c2: "#ddd6fe", label: "Violet"  },
                    { c1: "#fce7f3", c2: "#fbcfe8", label: "Pink"    },
                    { c1: "#fef3c7", c2: "#fde68a", label: "Yellow"  },
                    { c1: "#fee2e2", c2: "#fecaca", label: "Red"     },
                    { c1: "#e0f2fe", c2: "#bae6fd", label: "Sky"     },
                    { c1: "#d1fae5", c2: "#a7f3d0", label: "Green"   },
                    { c1: "#f3e8ff", c2: "#e9d5ff", label: "Purple"  },
                    { c1: "#fff7ed", c2: "#fed7aa", label: "Orange"  },
                    { c1: "#f1f5f9", c2: "#e2e8f0", label: "Gray"    },
                    { c1: "#ecfdf5", c2: "#bbf7d0", label: "Emerald" },
                  ].map(({ c1, c2, label }) => {
                    const active = lessonColor1 === c1;
                    return (
                      <TouchableOpacity
                        key={c1}
                        onPress={() => { setLessonColor1(c1); setLessonColor2(c2); }}
                        style={styles.colorPickerItem}
                      >
                        <View style={[styles.colorSwatchBtn, active && styles.colorDotActive]}>
                          <View style={[styles.colorSwatchHalf, { backgroundColor: c1 }]} />
                          <View style={[styles.colorSwatchHalf, { backgroundColor: c2 }]} />
                          {active && (
                            <View style={styles.colorSwatchCheck}>
                              <Ionicons name="checkmark" size={12} color="#fff" />
                            </View>
                          )}
                        </View>
                        <Text style={[styles.iconPickerLabel, active && { color: "#0f172a", fontWeight: "800" }]}>{label}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Live preview */}
              <Text style={styles.fieldLabel}>Preview</Text>
              <View style={[styles.lessonPreviewCard, { backgroundColor: lessonColor1 }]}>
                <View style={[styles.lessonPreviewIcon, { backgroundColor: lessonColor2 }]}>
                  <Ionicons name={lessonIcon || "book-outline"} size={24} color={lessonIconColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lessonPreviewTitle, { color: lessonIconColor }]} numberOfLines={1}>
                    {lessonTitle || "Lesson Title"}
                  </Text>
                  <Text style={styles.lessonPreviewSub} numberOfLines={2}>
                    {lessonSubtitle || "Short description will appear here"}
                  </Text>
                </View>
              </View>

              {/* Modules label */}
              <View style={styles.modulesLabelRow}>
                <Text style={styles.fieldLabel}>Modules ({lessonModules.length})</Text>
              </View>

              {lessonModules.length === 0 && (
                <View style={styles.docEmpty}>
                  <Ionicons name="document-text-outline" size={32} color="#c7d2fe" />
                  <Text style={styles.docEmptyText}>Use the buttons below to add content</Text>
                </View>
              )}

              {lessonModules.map((mod, i) => (
                <View key={i} style={styles.docBlock}>
                  {/* Module header with type badge + reorder + remove */}
                  <View style={styles.docBlockHeader}>
                    <View style={[styles.typeBadge, {
                      backgroundColor: mod.type === "text" ? "#f3e8ff" : mod.type === "image" ? "#e0f2fe" : "#fffbeb"
                    }]}>
                      <Ionicons
                        name={mod.type === "text" ? "document-text-outline" : mod.type === "image" ? "image-outline" : "videocam-outline"}
                        size={11}
                        color={mod.type === "text" ? "#8b5cf6" : mod.type === "image" ? "#0ea5e9" : "#f59e0b"}
                      />
                      <Text style={[styles.typeBadgeText, {
                        color: mod.type === "text" ? "#8b5cf6" : mod.type === "image" ? "#0ea5e9" : "#f59e0b"
                      }]}>{mod.type.charAt(0).toUpperCase() + mod.type.slice(1)} · {i + 1}</Text>
                    </View>
                    <View style={styles.docBlockActions}>
                      {i > 0 && (
                        <TouchableOpacity style={styles.reorderBtn} onPress={() => {
                          setLessonModules((p) => {
                            const arr = [...p];
                            [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
                            return arr;
                          });
                        }}>
                          <Ionicons name="chevron-up-outline" size={14} color="#6366f1" />
                        </TouchableOpacity>
                      )}
                      {i < lessonModules.length - 1 && (
                        <TouchableOpacity style={styles.reorderBtn} onPress={() => {
                          setLessonModules((p) => {
                            const arr = [...p];
                            [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
                            return arr;
                          });
                        }}>
                          <Ionicons name="chevron-down-outline" size={14} color="#6366f1" />
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity style={styles.docBlockRemove} onPress={() => setLessonModules((prev) => prev.filter((_, idx) => idx !== i))}>
                        <Ionicons name="trash-outline" size={13} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {mod.type === "text" && (
                    <>
                      <TextInput
                        style={styles.docBlockHeading}
                        value={mod.title || ""}
                        onChangeText={(v) => setLessonModules((p) => p.map((m, idx) => idx === i ? { ...m, title: v } : m))}
                        placeholder="Heading (optional)"
                        placeholderTextColor="#c0c8d8"
                      />
                      <TextInput
                        style={styles.docBlockBody}
                        value={mod.content || ""}
                        onChangeText={(v) => setLessonModules((p) => p.map((m, idx) => idx === i ? { ...m, content: v } : m))}
                        placeholder="Write content here..."
                        placeholderTextColor="#c0c8d8"
                        multiline textAlignVertical="top" scrollEnabled={false}
                      />
                    </>
                  )}
                  {mod.type === "image" && (
                    <>
                      {mod.url
                        ? <Image source={{ uri: mod.url }} style={styles.docBlockImage} resizeMode="cover" />
                        : <View style={styles.docBlockImageEmpty}><Ionicons name="image-outline" size={28} color="#bae6fd" /></View>
                      }
                      <View style={styles.docUrlRow}>
                        <Ionicons name="link-outline" size={13} color="#0ea5e9" style={{ marginRight: 6 }} />
                        <TextInput
                          style={styles.docUrlInput}
                          value={mod.url || ""}
                          onChangeText={(v) => setLessonModules((p) => p.map((m, idx) => idx === i ? { ...m, url: resolveMediaUrl(v) } : m))}
                          placeholder="Paste image URL..."
                          placeholderTextColor="#bbb"
                          autoCapitalize="none" keyboardType="url"
                        />
                      </View>
                    </>
                  )}
                  {mod.type === "video" && (
                    <>
                      <View style={styles.docBlockVideoEmpty}>
                        <Ionicons name="play-circle-outline" size={28} color="#f59e0b" />
                        <Text style={{ fontSize: 12, color: "#9ca3af", flex: 1 }} numberOfLines={1}>{mod.url || "No video URL yet"}</Text>
                      </View>
                      <View style={styles.docUrlRow}>
                        <Ionicons name="play-circle-outline" size={13} color="#f59e0b" style={{ marginRight: 6 }} />
                        <TextInput
                          style={styles.docUrlInput}
                          value={mod.url || ""}
                          onChangeText={(v) => setLessonModules((p) => p.map((m, idx) => idx === i ? { ...m, url: resolveMediaUrl(v) } : m))}
                          placeholder="Paste video URL..."
                          placeholderTextColor="#bbb"
                          autoCapitalize="none" keyboardType="url"
                        />
                      </View>
                      {/* Student submission Drive link */}
                      <View style={[styles.docUrlRow, { marginTop: 6, backgroundColor: "#fff7ed", borderRadius: 8, padding: 6 }]}>
                        <Ionicons name="cloud-upload-outline" size={13} color="#ea580c" style={{ marginRight: 6 }} />
                        <TextInput
                          style={[styles.docUrlInput, { color: "#ea580c" }]}
                          value={mod.studentVideoLink || ""}
                          onChangeText={(v) => setLessonModules((p) => p.map((m, idx) => idx === i ? { ...m, studentVideoLink: v.trim() } : m))}
                          placeholder="Student submission Drive folder link..."
                          placeholderTextColor="#fdba74"
                          autoCapitalize="none" keyboardType="url"
                        />
                      </View>
                      <Text style={{ fontSize: 10, color: "#9ca3af", marginLeft: 6, marginBottom: 4 }}>
                        Students will upload their video execution to this Drive folder link
                      </Text>
                    </>
                  )}
                </View>
              ))}

              {/* Add module buttons */}
              <View style={styles.docAddRow}>
                {[
                  { key: "text",  icon: "document-text-outline", label: "Text",  color: "#8b5cf6" },
                  { key: "image", icon: "image-outline",          label: "Image", color: "#0ea5e9" },
                  { key: "video", icon: "videocam-outline",       label: "Video", color: "#f59e0b" },
                ].map(({ key, icon, label, color }) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.docAddBtn, { borderColor: color }]}
                    onPress={() => setLessonModules((p) => [...p, key === "text" ? { type: "text", title: "", content: "" } : { type: key, url: "" }])}
                  >
                    <Ionicons name={icon} size={14} color={color} />
                    <Text style={[styles.docAddBtnText, { color }]}>{label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setLessonModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveLesson}>
                {loading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.saveBtnText}>{editingLesson ? "Update Lesson" : `Save Lesson (${lessonModules.length} modules)`}</Text>
                }
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ══ CREATE / EDIT QUIZ MODAL ══ */}
      <Modal visible={createModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.modalTitle}>{existingQuizId ? "Edit Quiz" : "Create Quiz"}</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>{modalLessonTitle}</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setCreateModalVisible(false)}>
                <Ionicons name="close" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Questions ({newQuestions.length})</Text>
              {newQuestions.map((q, qi) => (
                <QuestionForm key={qi} q={q} qIndex={qi} showRemove={newQuestions.length > 1}
                  onUpdateField={(field, val) => updateNewQ(qi, field, val)}
                  onUpdateOption={(oi, val) => updateNewQOption(qi, oi, val)}
                  onAddOption={() => addOptionToNewQ(qi)}
                  onRemoveOption={(oi) => removeOptionFromNewQ(qi, oi)}
                  onRemove={() => removeNewQuestion(qi)}
                />
              ))}
              <TouchableOpacity style={styles.addQBtn} onPress={addNewQuestion}>
                <Ionicons name="add-circle-outline" size={18} color="#6366f1" />
                <Text style={styles.addQBtnText}>Add Another Question</Text>
              </TouchableOpacity>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setCreateModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveQuiz}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{existingQuizId ? "Update Quiz" : `Save Quiz (${newQuestions.length} Q)`}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ══ ADD SINGLE QUESTION MODAL ══ */}
      <Modal visible={addQModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={styles.modalTitle}>Add Question</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>{selectedQuiz?.title}</Text>
              </View>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setAddQModalVisible(false)}>
                <Ionicons name="close" size={18} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <QuestionForm q={editQ} qIndex={0} showRemove={false}
                onUpdateField={(field, val) => setEditQ((prev) => ({ ...prev, [field]: val }))}
                onUpdateOption={updateEditQOption}
                onAddOption={addEditQOption}
                onRemoveOption={removeEditQOption}
                onRemove={() => {}}
              />
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddQModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveAddQ}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Add Question</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // ── Layout ──────────────────────────────────────────────────────
  root: { flex: 1, flexDirection: "row", backgroundColor: "#ffffffff" },

  // ── Sidebar ─────────────────────────────────────────────────────
  sidebar: {
    width: 200, backgroundColor: "#002c50ff",
    paddingVertical: 20, paddingHorizontal: 12,
    justifyContent: "space-between",
  },
  sidebarTop: { flex: 1 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 4, marginBottom: 20 },
  brandLogo: { width: 38, height: 38, borderRadius: 10 },
  brandName: { fontSize: 16, fontWeight: "800", color: "#f8fafc" },
  brandRole: { fontSize: 10, color: "#64748b", fontWeight: "600", marginTop: 1 },
  divider: { height: 1, backgroundColor: "#1e293b", marginBottom: 12 },

  navItem: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 11, paddingHorizontal: 10,
    borderRadius: 10, marginBottom: 4, position: "relative",
  },
  navIconWrap: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: "#1e293b",
    justifyContent: "center", alignItems: "center",
  },
  navLabel: { fontSize: 13, fontWeight: "600", color: "#94a3b8", flex: 1 },
  navActivePill: {
    position: "absolute", right: 0, top: "25%",
    width: 3, height: "50%", borderRadius: 2,
  },

  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: "#ef4444",
    paddingVertical: 12, borderRadius: 10,
  },
  logoutText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  // ── Main ────────────────────────────────────────────────────────
  main: { flex: 1, flexDirection: "column" },

  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#fff", paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#e2e8f0",
  },
  topBarTitle: { fontSize: 18, fontWeight: "800", color: "#0f172a" },
  topBarSub: { fontSize: 12, color: "#64748b", marginTop: 2 },
  adminBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "#eef2ff", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  adminBadgeText: { fontSize: 12, fontWeight: "700", color: "#6366f1" },

  // Stats row
  statsRow: {
    flexDirection: "row", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e2e8f0",
  },
  statCard: {
    flex: 1, borderRadius: 12, padding: 14, alignItems: "center", gap: 6,
  },
  statIconWrap: {
    width: 36, height: 36, borderRadius: 10,
    justifyContent: "center", alignItems: "center",
  },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: { fontSize: 11, fontWeight: "600", color: "#64748b" },

  content: { flex: 1, padding: 16 },

  // ── Tab bar ─────────────────────────────────────────────────────
  tabBar: {
    flexDirection: "row", backgroundColor: "#fff",
    borderRadius: 12, marginBottom: 14, overflow: "hidden",
    borderWidth: 1, borderColor: "#e2e8f0",
  },
  tab: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 5, paddingVertical: 12, borderBottomWidth: 2.5, borderBottomColor: "transparent",
  },
  tabText: { fontSize: 12, fontWeight: "700", color: "#94a3b8" },
  tabBadge: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  tabBadgeText: { fontSize: 10, fontWeight: "700" },

  // ── Tool row ────────────────────────────────────────────────────
  toolRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  searchBox: {
    flex: 1, flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 9,
    borderWidth: 1, borderColor: "#e2e8f0",
  },
  searchInput: { flex: 1, fontSize: 13, color: "#0f172a" },
  dangerBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "#ef4444", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10,
  },
  dangerBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },

  selectAllRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  selectAllText: { fontSize: 12, fontWeight: "600", color: "#64748b" },

  // ── User card ───────────────────────────────────────────────────
  userCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1.5, borderColor: "transparent",
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  userCardSelected: { borderColor: "#6366f1", backgroundColor: "#eef2ff" },
  avatar: { width: 42, height: 42, borderRadius: 21, justifyContent: "center", alignItems: "center" },
  avatarText: { fontSize: 17, fontWeight: "800" },
  userName: { fontSize: 14, fontWeight: "700", color: "#0f172a" },
  userEmail: { fontSize: 12, color: "#64748b", marginTop: 1 },
  userMeta: { fontSize: 11, color: "#94a3b8", marginTop: 1 },
  rolePill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  roleDot: { width: 6, height: 6, borderRadius: 3 },
  rolePillText: { fontSize: 10, fontWeight: "700" },
  deleteIconBtn: { padding: 8, borderRadius: 8, backgroundColor: "#fee2e2" },

  // ── Empty state ─────────────────────────────────────────────────
  emptyState: { alignItems: "center", paddingVertical: 48, gap: 8 },
  emptyIconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: "#f1f5f9", justifyContent: "center", alignItems: "center" },
  emptyTitle: { fontSize: 15, fontWeight: "700", color: "#475569" },
  emptySub: { fontSize: 12, color: "#94a3b8" },

  // ── Course block ────────────────────────────────────────────────
  coursesColumnsRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  courseBlock: { marginBottom: 20 },
  courseBlockColumn: { flex: 1, marginBottom: 0 },
  columnEmptyState: { alignItems: "center", paddingVertical: 24, gap: 6 },
  columnEmptyText: { fontSize: 12, color: "#94a3b8" },
  courseHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, marginBottom: 8,
  },
  courseHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  courseIconWrap: {
    width: 34, height: 34, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.9)",
    justifyContent: "center", alignItems: "center",
  },
  courseTitle: { fontSize: 14, fontWeight: "800", color: "#fff" },
  courseSub: { fontSize: 11, color: "rgba(255,255,255,0.7)", marginTop: 1 },
  coursePill: { backgroundColor: "rgba(255,255,255,0.2)", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  coursePillText: { fontSize: 11, fontWeight: "700", color: "#fff" },

  // ── Lesson row ──────────────────────────────────────────────────
  lessonRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderRadius: 12, marginBottom: 8,
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
    overflow: "visible",
  },
  lessonAccent: { width: 52, alignSelf: "stretch", justifyContent: "center", alignItems: "center", borderTopLeftRadius: 12, borderBottomLeftRadius: 12 },
  lessonInfo: { flex: 1, paddingVertical: 12, paddingHorizontal: 10 },
  lessonNum: { fontSize: 9, fontWeight: "800", color: "#94a3b8", letterSpacing: 0.8 },
  lessonTitle: { fontSize: 13, fontWeight: "700", color: "#0f172a", marginTop: 2 },
  lessonSub: { fontSize: 11, color: "#64748b", marginTop: 1 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: "600" },

  actionGroup: { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 8, zIndex: 1 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8,
  },
  actionBtnAdd: { backgroundColor: "#6366f1" },
  actionBtnEdit: { backgroundColor: "#8b5cf6" },
  actionBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  iconBtn: { backgroundColor: "#e0f2fe", borderRadius: 8, padding: 10 },
  iconBtnDanger: { backgroundColor: "#fee2e2" },
  deleteLessonBtn: {
    backgroundColor: "#fee2e2",
    borderRadius: 8,
    padding: 8,
    alignSelf: "center",
  },

  // ── Modals ──────────────────────────────────────────────────────
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 16 },
  modalSheet: {
    backgroundColor: "#fff", borderRadius: 20,
    width: "100%", maxWidth: 520, maxHeight: "90%", padding: 20,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 },
  modalTitle: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  modalSubtitle: { fontSize: 12, color: "#6366f1", fontWeight: "600", marginTop: 2 },
  modalCloseBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: "#f1f5f9", justifyContent: "center", alignItems: "center" },
  modalFooter: {
    flexDirection: "row", justifyContent: "flex-end", gap: 10,
    marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#f1f5f9",
  },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: "#e2e8f0" },
  cancelText: { color: "#64748b", fontWeight: "600", fontSize: 13 },
  saveBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, backgroundColor: "#6366f1" },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#475569", marginBottom: 10 },
  addQBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, padding: 12, borderRadius: 10,
    borderWidth: 1.5, borderColor: "#6366f1", borderStyle: "dashed", marginBottom: 8,
  },
  addQBtnText: { color: "#6366f1", fontWeight: "700", fontSize: 13 },

  // ── Question form ───────────────────────────────────────────────
  qFormCard: {
    backgroundColor: "#f8faff", borderRadius: 12, padding: 14,
    marginBottom: 12, borderWidth: 1, borderColor: "#e0e7ff",
  },
  qFormHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  typeBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#eef2ff", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3,
  },
  typeBadgeText: { fontSize: 11, color: "#6366f1", fontWeight: "700" },
  qRemoveBtn: { backgroundColor: "#fee2e2", borderRadius: 8, padding: 5 },
  modalInput: {
    borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 10,
    padding: 10, fontSize: 13, marginBottom: 10, backgroundColor: "#fff",
  },
  optionsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  optionsLabel: { fontSize: 11, fontWeight: "600", color: "#64748b", flex: 1 },
  addOptionBtn: {
    flexDirection: "row", alignItems: "center", gap: 3,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: "#6366f1",
  },
  addOptionText: { fontSize: 11, color: "#6366f1", fontWeight: "700" },
  optionRow: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 10,
    padding: 8, marginBottom: 6, backgroundColor: "#fff",
  },
  optionRowCorrect: { borderColor: "#22c55e", backgroundColor: "#f0fdf4" },
  optionInput: { flex: 1, fontSize: 13 },
  correctHint: { fontSize: 11, color: "#22c55e", fontWeight: "700", marginTop: 2 },

  // ── Lesson editor (non-fullscreen sheet) ────────────────────────
  lessonEditorSheet: {
    backgroundColor: "#fff", borderRadius: 20,
    width: "100%", maxWidth: 560, maxHeight: "92%", padding: 20,
  },
  lessonEditorHeader: {
    flexDirection: "row", alignItems: "center", marginBottom: 14,
  },
  lessonTitleRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#f8faff", borderWidth: 1, borderColor: "#e0e7ff",
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14,
  },
  lessonTitleInput: { flex: 1, fontSize: 15, fontWeight: "700", color: "#1e3a5f" },
  modulesLabelRow: { marginBottom: 8 },
  editorSaveBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#6366f1", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
  },
  editorSaveTxt: { color: "#fff", fontWeight: "700", fontSize: 12 },

  lessonRowCustom: { borderLeftWidth: 2, borderLeftColor: "#6366f1" },

  addNewLessonBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, backgroundColor: "#6366f1",
    paddingVertical: 12, borderRadius: 12, marginBottom: 16,
    shadowColor: "#6366f1", shadowOpacity: 0.3, shadowOffset: { width: 0, height: 4 }, shadowRadius: 8, elevation: 4,
  },
  addNewLessonBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  coursePickerRow: { marginBottom: 14 },
  coursePickerBtns: { flexDirection: "row", gap: 8, marginTop: 6 },
  coursePickerBtn: {
    flex: 1, paddingVertical: 8, borderRadius: 8,
    borderWidth: 1.5, borderColor: "#e2e8f0",
    alignItems: "center", backgroundColor: "#f8faff",
  },
  coursePickerBtnActive: { borderColor: "#6366f1", backgroundColor: "#eef2ff" },
  coursePickerBtnText: { fontSize: 12, fontWeight: "700", color: "#94a3b8" },
  coursePickerBtnTextActive: { color: "#6366f1" },
  docEmptyText: { fontSize: 13, color: "#94a3b8" },
  docBlock: {
    backgroundColor: "#f8faff", borderRadius: 12, padding: 12,
    marginBottom: 10, borderWidth: 1, borderColor: "#e0e7ff",
  },
  docBlockHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10,
  },
  docBlockActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  reorderBtn: {
    backgroundColor: "#eef2ff", borderRadius: 6, padding: 5,
  },
  docBlockHeading: {
    fontSize: 14, fontWeight: "700", color: "#1e3a5f",
    paddingVertical: 5, paddingHorizontal: 4, marginBottom: 6,
    borderBottomWidth: 1, borderBottomColor: "#e0e7ff",
  },
  docBlockBody: { fontSize: 13, lineHeight: 22, color: "#475569", paddingHorizontal: 4, minHeight: 60 },
  docBlockImage: { width: "100%", height: 160, borderRadius: 10, backgroundColor: "#e8edf5", marginBottom: 8 },
  docBlockImageEmpty: {
    width: "100%", height: 70, borderRadius: 10, backgroundColor: "#f0f9ff",
    borderWidth: 1.5, borderColor: "#bae6fd", borderStyle: "dashed",
    justifyContent: "center", alignItems: "center", marginBottom: 8,
  },
  docBlockVideoEmpty: {
    width: "100%", height: 60, borderRadius: 10, backgroundColor: "#fffbeb",
    borderWidth: 1.5, borderColor: "#fde68a", borderStyle: "dashed",
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, marginBottom: 8, paddingHorizontal: 12,
  },
  docUrlRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderWidth: 1, borderColor: "#e0e7ff",
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 7, marginTop: 4,
  },
  docUrlInput: { flex: 1, fontSize: 12, color: "#374151" },
  docBlockRemove: {
    backgroundColor: "#fee2e2", borderRadius: 6, padding: 5,
  },
  docAddRow: {
    flexDirection: "row", gap: 8, marginTop: 4, marginBottom: 8,
  },
  docAddBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1.5, backgroundColor: "#fff",
  },
  docAddBtnText: { fontSize: 12, fontWeight: "700" },

  // ── Home ────────────────────────────────────────────────────────
  homeBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: "#00206bff", borderRadius: 16, padding: 20, marginBottom: 20,
    overflow: "hidden",
  },
  homeBannerLeft: { flex: 1, marginRight: 12 },
  homeBannerGreeting: { fontSize: 12, fontWeight: "600", color: "#94a3b8", marginBottom: 4 },
  homeBannerTitle: { fontSize: 20, fontWeight: "800", color: "#f8fafc", marginBottom: 6 },
  homeBannerSub: { fontSize: 12, color: "#64748b", lineHeight: 18 },
  homeBannerLogo: { width: 70, height: 70, opacity: 0.9 },

  homeSection: { fontSize: 13, fontWeight: "800", color: "#475569", marginBottom: 12, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.6 },

  homeStatsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  homeStatCard: {
    width: "47%", borderRadius: 14, padding: 16, alignItems: "center", gap: 8,
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  homeStatIcon: { width: 42, height: 42, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  homeStatValue: { fontSize: 24, fontWeight: "800" },
  homeStatLabel: { fontSize: 11, fontWeight: "600", color: "#64748b" },

  homeActionsGrid: { flexDirection: "row", gap: 10, marginBottom: 20 },
  homeActionCard: {
    flex: 1, borderRadius: 14, padding: 14, alignItems: "center", gap: 6,
    borderWidth: 1.5,
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  homeActionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  homeActionLabel: { fontSize: 11, fontWeight: "700", textAlign: "center" },

  progressCard: {
    backgroundColor: "#fff", borderRadius: 14, padding: 16, marginBottom: 12,
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  progressCardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  progressCourseIcon: { width: 30, height: 30, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  progressCourseTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#0f172a" },
  progressCoursePct: { fontSize: 16, fontWeight: "800" },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  progressRowLabel: { fontSize: 11, fontWeight: "600", color: "#64748b", width: 50 },
  progressBarBg: { flex: 1, height: 7, backgroundColor: "#f1f5f9", borderRadius: 4, overflow: "hidden" },
  progressBarFill: { height: "100%", borderRadius: 4 },
  progressRowCount: { fontSize: 11, fontWeight: "700", color: "#475569", width: 30, textAlign: "right" },

  recentUsersCard: {
    backgroundColor: "#fff", borderRadius: 14, overflow: "hidden", marginBottom: 20,
    shadowColor: "#000", shadowOpacity: 0.04, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  recentUserRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: "#f1f5f9",
  },
  recentAvatar: { width: 36, height: 36, borderRadius: 18, justifyContent: "center", alignItems: "center" },
  recentAvatarText: { fontSize: 14, fontWeight: "800" },
  recentName: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  recentEmail: { fontSize: 11, color: "#64748b", marginTop: 1 },
  recentRolePill: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  recentRoleText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  recentEmpty: { padding: 20, textAlign: "center", color: "#94a3b8", fontSize: 13 },

  // ── Icon & color pickers ────────────────────────────────────────
  hScrollWrapper: {
    borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 12,
    backgroundColor: "#f8faff", marginBottom: 14,
    paddingVertical: 8, paddingHorizontal: 6,
  },
  iconPickerItem: {
    alignItems: "center", justifyContent: "center", gap: 4,
    width: 60, paddingVertical: 8, borderRadius: 10,
    borderWidth: 1.5, borderColor: "#e2e8f0", backgroundColor: "#fff",
  },
  iconPickerLabel: { fontSize: 9, fontWeight: "700", color: "#94a3b8" },
  colorPickerItem: {
    alignItems: "center", justifyContent: "center", gap: 4,
    minWidth: 44,
  },
  colorDot: {
    width: 34, height: 34, borderRadius: 17,
    justifyContent: "center", alignItems: "center",
  },
  colorDotActive: { borderWidth: 2.5, borderColor: "#0f172a" },
  colorSwatchBtn: {
    width: 44, height: 34, borderRadius: 10, overflow: "hidden",
    flexDirection: "row", borderWidth: 1.5, borderColor: "transparent",
  },
  colorSwatchHalf: { flex: 1, height: "100%" },
  colorSwatchCheck: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: "center", alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
  },

  // ── Lesson preview card ─────────────────────────────────────────
  lessonPreviewCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 14, padding: 14, marginBottom: 16,
    shadowColor: "#000", shadowOpacity: 0.06, shadowOffset: { width: 0, height: 2 }, shadowRadius: 6, elevation: 2,
  },
  lessonPreviewIcon: {
    width: 48, height: 48, borderRadius: 14,
    justifyContent: "center", alignItems: "center",
  },
  lessonPreviewTitle: { fontSize: 14, fontWeight: "800", marginBottom: 3 },
  lessonPreviewSub: { fontSize: 12, color: "#64748b", lineHeight: 16 },

  // ── Confirm dialog ──────────────────────────────────────────────
  confirmOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center", alignItems: "center", padding: 24,
  },
  confirmBox: {
    backgroundColor: "#fff", borderRadius: 20, padding: 24,
    width: "100%", maxWidth: 380, alignItems: "center",
    shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
  },
  confirmIconWrap: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: "#fee2e2", justifyContent: "center", alignItems: "center", marginBottom: 14,
  },
  confirmTitle: { fontSize: 17, fontWeight: "800", color: "#0f172a", marginBottom: 8, textAlign: "center" },
  confirmMessage: { fontSize: 13, color: "#64748b", textAlign: "center", marginBottom: 22, lineHeight: 20 },
  confirmBtns: { flexDirection: "row", gap: 10, width: "100%" },
  confirmCancel: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1.5, borderColor: "#e2e8f0", alignItems: "center",
  },
  confirmCancelText: { fontWeight: "700", color: "#64748b", fontSize: 14 },
  confirmDelete: {
    flex: 1, paddingVertical: 12, borderRadius: 12,
    backgroundColor: "#ef4444", alignItems: "center",
    flexDirection: "row", justifyContent: "center", gap: 6,
  },
  confirmDeleteText: { fontWeight: "700", color: "#fff", fontSize: 14 },
});
