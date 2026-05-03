import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { CheckCircle2, Clock, ChevronRight } from "lucide-react-native";
import { useAuth } from "../../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

type Track = { id: string; title: string; subtitle: string; color: string };
type Lesson = {
  id: string;
  track_id: string;
  order: number;
  title: string;
  summary: string;
  duration_min: number;
  xp_reward: number;
};

export default function Lessons() {
  const { track } = useLocalSearchParams<{ track?: string }>();
  const router = useRouter();
  const { i18n, apiFetch } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [activeTrack, setActiveTrack] = useState<string | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const [t, p] = await Promise.all([apiFetch("/tracks"), apiFetch("/progress")]);
      setTracks(t);
      setCompleted(p?.completed_lessons || []);
      const initial = (track as string) || t[0]?.id;
      setActiveTrack(initial);
      const ls = await apiFetch(`/tracks/${initial}/lessons`);
      setLessons(ls);
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [track])
  );

  const switchTrack = async (tid: string) => {
    setActiveTrack(tid);
    setLoading(true);
    try {
      const ls = await apiFetch(`/tracks/${tid}/lessons`);
      setLessons(ls);
    } finally {
      setLoading(false);
    }
  };

  const activeTrackObj = tracks.find((x) => x.id === activeTrack);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{i18n.lessons}</Text>
        <Text style={styles.subtitle}>Pick a track and start learning, sisi.</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        {tracks.map((t) => {
          const active = t.id === activeTrack;
          return (
            <TouchableOpacity
              key={t.id}
              testID={`track-tab-${t.id}`}
              onPress={() => switchTrack(t.id)}
              style={[
                styles.tab,
                active && { backgroundColor: t.color, borderColor: t.color },
              ]}
              activeOpacity={0.85}
            >
              <Text style={[styles.tabText, active && { color: "#fff" }]}>{t.title}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.brandPrimary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        >
          {lessons.map((l, idx) => {
            const done = completed.includes(l.id);
            return (
              <TouchableOpacity
                key={l.id}
                testID={`lesson-${l.id}`}
                style={[styles.lessonCard, done && styles.lessonCardDone]}
                activeOpacity={0.85}
                onPress={() => router.push(`/lesson/${l.id}`)}
              >
                <View
                  style={[
                    styles.lessonNum,
                    {
                      backgroundColor: done
                        ? COLORS.success
                        : activeTrackObj?.color || COLORS.brandPrimary,
                    },
                  ]}
                >
                  {done ? (
                    <CheckCircle2 color="#fff" size={20} />
                  ) : (
                    <Text style={styles.lessonNumText}>{idx + 1}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lessonTitle}>{l.title}</Text>
                  <Text style={styles.lessonSummary} numberOfLines={1}>
                    {l.summary}
                  </Text>
                  <View style={styles.lessonMeta}>
                    <Clock color={COLORS.textSecondary} size={13} />
                    <Text style={styles.metaText}>{l.duration_min} min</Text>
                    <Text style={[styles.metaText, { marginLeft: 12 }]}>+{l.xp_reward} XP</Text>
                  </View>
                </View>
                <ChevronRight color={COLORS.inactive} size={22} />
              </TouchableOpacity>
            );
          })}
          <View style={{ height: SPACING.xxl }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  title: { fontSize: 32, fontWeight: "900", color: COLORS.textPrimary },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, marginTop: SPACING.xs },
  tabs: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, gap: SPACING.sm },
  tab: {
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    borderRadius: RADIUS.full,
    justifyContent: "center",
    backgroundColor: COLORS.bgSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  tabText: { fontWeight: "700", color: COLORS.textPrimary, fontSize: 14 },
  list: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xs },
  lessonCard: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
  },
  lessonCardDone: { borderColor: COLORS.success, opacity: 0.85 },
  lessonNum: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  lessonNumText: { color: "#fff", fontWeight: "900", fontSize: 17 },
  lessonTitle: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary },
  lessonSummary: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  lessonMeta: { flexDirection: "row", alignItems: "center", marginTop: 6, gap: 4 },
  metaText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: "600" },
});
