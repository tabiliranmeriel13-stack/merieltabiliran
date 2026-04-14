import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../firebase";
import {
  collection, getDocs, query, orderBy, where,
} from "firebase/firestore";
import { getActiveDatabase } from "../../config/database";
import mysqlService from "../../services/mysqlService";

const C = {
  primary:      "#4338CA",
  primaryDark:  "#3730A3",
  primaryLight: "#EEF2FF",
  accent:       "#818CF8",
  success:      "#059669",
  successBg:    "#ECFDF5",
  danger:       "#DC2626",
  dangerBg:     "#FEF2F2",
  warning:      "#D97706",
  warningBg:    "#FFFBEB",
  text:         "#1E1B4B",
  textSub:      "#6B7280",
  border:       "#E5E7EB",
  bg:           "#F5F5FF",
  card:         "#FFFFFF",
};

const AVATAR_PALETTE = [
  "#6366F1","#8B5CF6","#EC4899","#F59E0B",
  "#10B981","#3B82F6","#EF4444","#14B8A6",
];

const avatarColor = (name = "") =>
  AVATAR_PALETTE[(name.charCodeAt(0) || 0) % AVATAR_PALETTE.length];

const initials = (name = "") => {
  const p = name.trim().split(" ");
  return p.length >= 2
    ? (p[0][0] + p[p.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

const avgScore = (quizzes) =>
  quizzes.length
    ? Math.round(quizzes.reduce((s, q) => s + q.percentage, 0) / quizzes.length)
    : 0;

const passRate = (quizzes) =>
  quizzes.length
    ? Math.round((quizzes.filter((q) => q.passed).length / quizzes.length) * 100)
    : 0;

export default function ManageStudents({ navigation }) {
  const [students, setStudents]               = useState([]);
  const [filtered, setFiltered]               = useState([]);
  const [sections, setSections]               = useState([]);
  const [activeSection, setActiveSection]     = useState("A");
  const [expandedId, setExpandedId]           = useState(null);
  const [loading, setLoading]                 = useState(true);
  const [refreshing, setRefreshing]           = useState(false);

  const sort = (list) => [...list].sort((a, b) => a.studentName.localeCompare(b.studentName));

  const fetchResults = async () => {
    if (!refreshing) setLoading(true);
    try {
      const dbMode = await getActiveDatabase();
      let data = [];

      if (dbMode === "mysql") {
        const res = await mysqlService.getStudentQuizHistory();
        if (res.success) {
          data = res.students.map((s) => ({
            studentId: s.studentId,
            studentName: s.fullName,
            section: s.section || "No Section",
            email: s.email,
            quizzes: s.quizResults.map((q) => {
              const total = q.total || 100, score = q.score || 0;
              const pct = Math.round((score / total) * 100);
              return { id: q.resultId, quizTitle: q.quizTitle || q.lessonTitle, score, total, percentage: pct, passed: pct >= 70 };
            }).sort((a, b) => a.quizTitle.localeCompare(b.quizTitle)),
          }));
        }
      } else {
        // 1. Fetch all registered students
        const usersSnap = await getDocs(query(collection(db, "users"), where("role", "==", "student")));
        const map = {};       // keyed by studentId (may differ from uid)
        const uidToStudentId = {}; // uid → studentId for cross-referencing
        usersSnap.forEach((d) => {
          const u = d.data();
          // QuizScreen saves studentId as userData.studentId || uid
          const sid = u.studentId || d.id;
          uidToStudentId[d.id] = sid;
          map[sid] = {
            studentId: sid,
            studentName: u.name || "Unknown",
            section: u.section || "No Section",
            email: u.email || "N/A",
            quizzes: [],
          };
          // also index by uid so we can find the student either way
          if (sid !== d.id) map[d.id] = map[sid];
        });

        // 2. Attach quiz results
        const snap = await getDocs(query(collection(db, "progress"), orderBy("timestamp", "desc")));
        for (const d of snap.docs) {
          const item = d.data(), sid = item.studentId;
          if (!map[sid]) continue; // skip orphaned results with no matching student
          const total = item.total || 100, score = item.score || 0, pct = Math.round((score / total) * 100);
          map[sid].quizzes.push({ id: d.id, quizTitle: item.quizTitle || item.lessonTitle, score, total, percentage: pct, passed: pct >= 70 });
        }
        // Deduplicate: only keep entries where key === studentId (remove uid aliases)
        data = Object.entries(map)
          .filter(([key, val]) => key === val.studentId)
          .map(([, val]) => ({ ...val, quizzes: val.quizzes.sort((a, b) => a.quizTitle.localeCompare(b.quizTitle)) }));
      }

      data = sort(data);
      setStudents(data);

      const counts = {};
      data.forEach((s) => { counts[s.section] = (counts[s.section] || 0) + 1; });
      const tabs = [
        ...["A", "B", "C"].map((n) => ({ name: n, count: counts[n] || 0 })),
      ];
      setSections(tabs);
      // use `data` directly — setStudents is async so `students` is still stale here
      setActiveSection((prev) => {
        setFiltered(sort(data.filter((s) => s.section === prev)));
        return prev;
      });
    } catch (e) {
      console.log(e);
      Alert.alert("Error", "Failed to fetch data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchResults(); }, []);

  const switchSection = (sec) => {
    setActiveSection(sec);
    setExpandedId(null);
    setFiltered(sort(students.filter((s) => s.section === sec)));
  };

  useEffect(() => {
    setFiltered(sort(students.filter((s) => s.section === activeSection)));
  }, [students, activeSection]);

  const onRefresh = () => { setRefreshing(true); fetchResults(); };

  /* ── Loading ── */
  if (loading) {
    return (
      <View style={s.loadWrap}>
        <View style={s.loadCard}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={s.loadText}>Loading students…</Text>
        </View>
      </View>
    );
  }

  const sectionStudents = filtered;

  return (
    <SafeAreaView style={s.root} edges={["top"]}>
      <StatusBar barStyle="light-content" backgroundColor={C.primaryDark} />

      {/* ── HEADER ── */}
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <Text style={s.backArrow}>‹</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>Manage Students</Text>
          <Text style={s.headerSub}>{`Section ${activeSection}`} · {sectionStudents.length} students</Text>
        </View>
      </View>



      {/* ── SECTION TABS ── */}
      <View style={s.tabBar}>
        {sections.map((sec) => {
          const active = activeSection === sec.name;
          return (
            <TouchableOpacity
              key={sec.name}
              style={[s.tabItem, active && s.tabItemActive]}
              onPress={() => switchSection(sec.name)}
              activeOpacity={0.75}
            >
              <Text style={[s.tabText, active && s.tabTextActive]}>{`Section ${sec.name}`}</Text>
              <View style={[s.tabPill, active && s.tabPillActive]}>
                <Text style={[s.tabPillText, active && s.tabPillTextActive]}>{sec.count}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── LIST ── */}
      <ScrollView
        style={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} />}
      >
        <View style={s.listWrap}>
          {sectionStudents.length === 0 ? (
            <View style={s.empty}>
              <Text style={s.emptyIcon}>🎓</Text>
              <Text style={s.emptyTitle}>No students in Section {activeSection}</Text>
              <Text style={s.emptySub}>Pull down to refresh</Text>
            </View>
          ) : (
            sectionStudents.map((student) => {
              const expanded = expandedId === student.studentId;
              const avg = avgScore(student.quizzes);
              const pr  = passRate(student.quizzes);
              const ac  = avatarColor(student.studentName);
              const scoreColor = avg >= 70 ? C.success : avg >= 50 ? C.warning : C.danger;

              return (
                <View key={student.studentId} style={s.card}>
                  {/* left accent */}
                  <View style={[s.cardAccent, { backgroundColor: ac }]} />

                  <TouchableOpacity
                    style={s.cardRow}
                    onPress={() => setExpandedId(expanded ? null : student.studentId)}
                    activeOpacity={0.75}
                  >
                    {/* Avatar */}
                    <View style={[s.avatar, { backgroundColor: ac }]}>
                      <Text style={s.avatarTxt}>{initials(student.studentName)}</Text>
                    </View>

                    {/* Name + meta */}
                    <View style={s.cardBody}>
                      <Text style={s.cardName}>{student.studentName}</Text>
                      <Text style={s.cardEmail} numberOfLines={1}>{student.email}</Text>
                      <View style={s.cardMeta}>
                        <Text style={s.sectionChip}>§ {student.section}</Text>
                        <Text style={s.metaChip}>📚 {student.quizzes.length} quizzes</Text>
                        <Text style={s.metaChip}>✅ {pr}% pass rate</Text>
                      </View>
                    </View>

                    {/* Score ring */}
                    <View style={[s.scoreRing, { borderColor: scoreColor }]}>
                      <Text style={[s.scoreRingNum, { color: scoreColor }]}>{avg}%</Text>
                      <Text style={s.scoreRingLbl}>avg</Text>
                    </View>

                    <Text style={s.chevron}>{expanded ? "▲" : "▼"}</Text>
                  </TouchableOpacity>

                  {/* ── EXPANDED ── */}
                  {expanded && (
                    <View style={s.quizPanel}>
                      <View style={s.quizPanelHeader}>
                        <Text style={s.quizPanelTitle}>Quiz Results</Text>
                        <Text style={s.quizPanelSub}>{student.quizzes.length} total</Text>
                      </View>

                      {student.quizzes.length === 0 ? (
                        <Text style={s.noQuiz}>No quiz results yet</Text>
                      ) : (
                        student.quizzes.map((quiz) => (
                          <View key={quiz.id} style={s.quizRow}>
                            {/* status stripe */}
                            <View style={[s.quizStripe, { backgroundColor: quiz.passed ? C.success : C.danger }]} />

                            <View style={s.quizContent}>
                              <View style={s.quizTop}>
                                <Text style={s.quizTitle} numberOfLines={2}>{quiz.quizTitle}</Text>
                                <View style={[s.badge, { backgroundColor: quiz.passed ? C.successBg : C.dangerBg }]}>
                                  <Text style={[s.badgeTxt, { color: quiz.passed ? C.success : C.danger }]}>
                                    {quiz.passed ? "Passed" : "Failed"}
                                  </Text>
                                </View>
                              </View>

                              <View style={s.quizScoreRow}>
                                <Text style={s.quizScore}>{quiz.score} / {quiz.total}</Text>
                                <Text style={[s.quizPct, { color: quiz.passed ? C.success : C.danger }]}>
                                  {quiz.percentage}%
                                </Text>
                              </View>

                              <View style={s.bar}>
                                <View style={[s.barFill, {
                                  width: `${quiz.percentage}%`,
                                  backgroundColor: quiz.passed ? C.success : C.danger,
                                }]} />
                              </View>

                            </View>
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  /* Loading */
  loadWrap: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.bg },
  loadCard: { alignItems: "center", backgroundColor: C.card, borderRadius: 20, padding: 32, elevation: 4,
    shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  loadText: { marginTop: 14, color: C.textSub, fontSize: 15 },

  /* Header */
  header: {
    backgroundColor: C.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.18)",
    justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  backArrow: { color: "#fff", fontSize: 26, lineHeight: 30, fontWeight: "300" },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "800", letterSpacing: 0.3 },
  headerSub: { color: "rgba(255,255,255,0.7)", fontSize: 12, marginTop: 2 },

  /* Stats strip */

  /* Section tabs */
  tabBar: {
    flexDirection: "row",
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  tabItem: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 13,
    borderBottomWidth: 3,
    borderBottomColor: "transparent",
    gap: 6,
  },
  tabItemActive: { borderBottomColor: C.primary },
  tabText: { fontSize: 13, fontWeight: "600", color: C.textSub },
  tabTextActive: { color: C.primary },
  tabPill: {
    backgroundColor: C.border,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  tabPillActive: { backgroundColor: C.primaryLight },
  tabPillText: { fontSize: 11, fontWeight: "700", color: C.textSub },
  tabPillTextActive: { color: C.primary },

  /* List */
  scroll: { flex: 1 },
  listWrap: { padding: 16 },

  /* Empty */
  empty: { alignItems: "center", paddingVertical: 70 },
  emptyIcon: { fontSize: 52, marginBottom: 14 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: C.text },
  emptySub: { fontSize: 13, color: C.textSub, marginTop: 6 },

  /* Student card */
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: "column",
    overflow: "hidden",
    elevation: 3,
    shadowColor: C.primary,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  cardAccent: { height: 4, width: "100%" },
  cardRow: { flexDirection: "row", alignItems: "center", padding: 14 },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  avatarTxt: { color: "#fff", fontWeight: "800", fontSize: 17 },
  cardBody: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: "700", color: C.text },
  cardEmail: { fontSize: 11, color: C.textSub, marginTop: 1, marginBottom: 2 },
  cardMeta: { flexDirection: "row", gap: 10, marginTop: 4, flexWrap: "wrap" },
  metaChip: { fontSize: 11, color: C.textSub },
  sectionChip: { fontSize: 11, color: C.primary, fontWeight: "700" },
  scoreRing: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 3, justifyContent: "center", alignItems: "center", marginRight: 8,
  },
  scoreRingNum: { fontSize: 14, fontWeight: "800" },
  scoreRingLbl: { fontSize: 9, color: C.textSub, marginTop: -2 },
  chevron: { fontSize: 11, color: C.textSub },

  /* Quiz panel */
  quizPanel: { backgroundColor: "#F8F7FF", borderTopWidth: 1, borderTopColor: C.border, padding: 14 },
  quizPanelHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  quizPanelTitle: { fontSize: 13, fontWeight: "700", color: C.text },
  quizPanelSub: { fontSize: 12, color: C.textSub },
  noQuiz: { textAlign: "center", color: C.textSub, paddingVertical: 16, fontSize: 13 },

  quizRow: {
    flexDirection: "row",
    backgroundColor: C.card,
    borderRadius: 12,
    marginBottom: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
  },
  quizStripe: { width: 4 },
  quizContent: { flex: 1, padding: 12 },
  quizTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 },
  quizTitle: { flex: 1, fontSize: 13, fontWeight: "600", color: C.text, marginRight: 8 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt: { fontSize: 11, fontWeight: "700" },
  quizScoreRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  quizScore: { fontSize: 12, color: C.textSub },
  quizPct: { fontSize: 13, fontWeight: "700" },
  bar: { height: 5, backgroundColor: C.border, borderRadius: 4, overflow: "hidden", marginBottom: 10 },
  barFill: { height: 5, borderRadius: 4 },
});
