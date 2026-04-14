// screens/student/DownloadedVideosScreen.js
// Shows all videos cached for offline playback

import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Alert, ActivityIndicator, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { VideoView, useVideoPlayer } from "expo-video";
import * as FileSystem from "expo-file-system/legacy";
import { listCachedVideos, clearAllCachedVideos } from "../../services/videoCacheService";

function VideoPlayer({ uri }) {
  const source = { uri };
  const player = useVideoPlayer(source, (p) => { p.loop = false; });
  return (
    <VideoView
      player={player}
      style={styles.video}
      fullscreenOptions={{ isFullscreenButtonHidden: false }}
      allowsPictureInPicture
    />
  );
}

function VideoItem({ item, onDelete }) {
  const [expanded, setExpanded] = useState(false);

  // Shorten the filename for display
  const displayName = item.name.replace(/_/g, ' ').replace(/\.mp4$/, '').slice(-40) + '…';

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.cardHeader} onPress={() => setExpanded((v) => !v)} activeOpacity={0.8}>
        <View style={styles.cardIcon}>
          <Ionicons name="film-outline" size={20} color="#3b82f6" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName} numberOfLines={1}>{displayName}</Text>
          <Text style={styles.cardSize}>{item.sizeMb} MB · Saved offline</Text>
        </View>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() =>
            Alert.alert("Delete video?", "This will remove it from offline storage.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => onDelete(item) },
            ])
          }
        >
          <Ionicons name="trash-outline" size={18} color="#ef4444" />
        </TouchableOpacity>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18} color="#9ca3af" style={{ marginLeft: 6 }}
        />
      </TouchableOpacity>

      {expanded && <VideoPlayer uri={item.uri} />}
    </View>
  );
}

export default function DownloadedVideosScreen({ navigation, embedded = false }) {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await listCachedVideos();
    setVideos(list);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleDelete = async (item) => {
    const info = await FileSystem.getInfoAsync(item.uri);
    if (info.exists) {
      await FileSystem.deleteAsync(item.uri, { idempotent: true });
    }
    setVideos((prev) => prev.filter((v) => v.uri !== item.uri));
  };

  const handleClearAll = () => {
    Alert.alert("Clear all downloads?", "All offline videos will be deleted.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All", style: "destructive",
        onPress: async () => {
          await clearAllCachedVideos();
          setVideos([]);
        },
      },
    ]);
  };

  const totalMb = videos.reduce((sum, v) => sum + parseFloat(v.sizeMb || 0), 0).toFixed(1);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header — hidden when embedded inside dashboard tabs */}
      {!embedded && (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#333" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Downloaded Videos</Text>
            {videos.length > 0 && (
              <Text style={styles.headerSub}>{videos.length} video{videos.length !== 1 ? 's' : ''} · {totalMb} MB</Text>
            )}
          </View>
          {videos.length > 0 && (
            <TouchableOpacity onPress={handleClearAll} style={styles.clearBtn}>
              <Ionicons name="trash-outline" size={18} color="#ef4444" />
              <Text style={styles.clearText}>Clear all</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      {/* Inline header when embedded */}
      {embedded && videos.length > 0 && (
        <View style={[styles.header, { paddingHorizontal: 16, paddingVertical: 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerSub}>{videos.length} video{videos.length !== 1 ? 's' : ''} · {totalMb} MB</Text>
          </View>
          <TouchableOpacity onPress={handleClearAll} style={styles.clearBtn}>
            <Ionicons name="trash-outline" size={18} color="#ef4444" />
            <Text style={styles.clearText}>Clear all</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <ActivityIndicator size="large" color="#3b82f6" style={{ marginTop: 60 }} />
      ) : videos.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cloud-download-outline" size={60} color="#d1d5db" />
          <Text style={styles.emptyTitle}>No downloads yet</Text>
          <Text style={styles.emptySub}>Videos you download from lessons will appear here for offline viewing.</Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          keyExtractor={(item) => item.uri}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <VideoItem item={item} onDelete={handleDelete} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f0f4ff", paddingTop: Platform.OS === "android" ? 25 : 0 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: "#e5e7eb",
    backgroundColor: "#fff",
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: "#f3f4f6", justifyContent: "center", alignItems: "center",
  },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#111" },
  headerSub: { fontSize: 12, color: "#6b7280", marginTop: 1 },
  clearBtn: { flexDirection: "row", alignItems: "center", gap: 4, padding: 8 },
  clearText: { color: "#ef4444", fontSize: 13, fontWeight: "600" },
  list: { padding: 16, gap: 12 },
  card: {
    backgroundColor: "#fff", borderRadius: 16,
    shadowColor: "#000", shadowOpacity: 0.07, shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8, elevation: 4, overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row", alignItems: "center", gap: 10, padding: 14,
  },
  cardIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#eff6ff", justifyContent: "center", alignItems: "center",
  },
  cardName: { fontSize: 13, fontWeight: "600", color: "#1f2937" },
  cardSize: { fontSize: 11, color: "#6b7280", marginTop: 2 },
  deleteBtn: { padding: 6 },
  video: { width: "100%", height: 210, backgroundColor: "#000" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: "#374151", marginTop: 16 },
  emptySub: { fontSize: 13, color: "#9ca3af", textAlign: "center", marginTop: 8, lineHeight: 20 },
});
