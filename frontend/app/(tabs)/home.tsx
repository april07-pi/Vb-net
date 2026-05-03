import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Flame, Star, Sparkles, ChevronRight } from "lucide-react-native";
import { useAuth } from "../../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

type Track = { id: string; title: string; subtitle: string; color: string; order: number };

export default function Home() {
  const { user, i18n, apiFetch, refreshUser } = useAuth();
  const router = useRouter();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [t, p] = await Promise.all([apiFetch("/tracks"), apiFetch("/progress")]);
      setTracks(t);
      setProgress(p);
    } catch (e) {
      // ignore
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
      refreshUser();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
      </View>
    );
  }

  const xp = progress?.xp ?? user?.xp ?? 0;
  const streak = progress?.streak ?? user?.streak ?? 0;
  const level = progress?.level?.level ?? 1;
  const xpInLevel = progress?.level?.xp_in_level ?? 0;
  const xpForNext = progress?.level?.xp_for_next ?? 100;
  const completed: string[] = progress?.completed_lessons || [];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.brandPrimary} />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Sawubona,</Text>
            <Text testID="user-name" style={styles.name}>
              {user?.name} 💖
            </Text>
          </View>
        </View>

        {/* Stats bento grid */}
        <View style={styles.statsRow}>
          <View testID="stat-streak" style={[styles.statCard, { backgroundColor: COLORS.brandPrimary }]}>
            <Flame color="#fff" size={28} />
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel}>{i18n.streak}</Text>
          </View>
          <View testID="stat-xp" style={[styles.statCard, { backgroundColor: COLORS.brandSecondary }]}>
            <Star color="#fff" size={28} />
            <Text style={styles.statValue}>{xp}</Text>
            <Text style={styles.statLabel}>{i18n.xp}</Text>
          </View>
          <View testID="stat-level" style={[styles.statCard, { backgroundColor: COLORS.brandTertiary }]}>
            <Sparkles color="#fff" size={28} />
            <Text style={styles.statValue}>{level}</Text>
            <Text style={styles.statLabel}>{i18n.level}</Text>
          </View>
        </View>

        {/* Level progress */}
        <View style={styles.levelCard}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SPACING.sm }}>
            <Text style={styles.levelTitle}>
              {i18n.level} {level}
            </Text>
            <Text style={styles.levelPct}>
              {xpInLevel} / {xpForNext} XP
            </Text>
          </View>
          <View style={styles.progressBg}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, (xpInLevel / xpForNext) * 100)}%` },
              ]}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>{i18n.your_tracks}</Text>

        {tracks.map((t) => {
          // count completed in track is computed by lessons page
          return (
            <TouchableOpacity
              key={t.id}
              testID={`track-${t.id}`}
              style={[styles.trackCard, { borderLeftColor: t.color }]}
              activeOpacity={0.85}
              onPress={() => router.push(`/(tabs)/lessons?track=${t.id}`)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.trackTitle}>{t.title}</Text>
                <Text style={styles.trackSub}>{t.subtitle}</Text>
              </View>
              <View style={[styles.trackArrow, { backgroundColor: t.color }]}>
                <ChevronRight color="#fff" size={20} />
              </View>
            </TouchableOpacity>
          );
        })}

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: SPACING.lg,
  },
  greeting: { fontSize: 16, color: COLORS.textSecondary, fontWeight: "500" },
  name: { fontSize: 28, color: COLORS.textPrimary, fontWeight: "900", marginTop: 2 },
  statsRow: { flexDirection: "row", gap: SPACING.sm, marginBottom: SPACING.md },
  statCard: {
    flex: 1,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    minHeight: 110,
    justifyContent: "space-between",
  },
  statValue: { color: "#fff", fontSize: 28, fontWeight: "900", marginTop: SPACING.sm },
  statLabel: { color: "#fff", fontSize: 11, fontWeight: "700", letterSpacing: 0.5, opacity: 0.95, textTransform: "uppercase" },
  levelCard: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  levelTitle: { fontSize: 16, fontWeight: "800", color: COLORS.textPrimary },
  levelPct: { fontSize: 14, color: COLORS.textSecondary, fontWeight: "600" },
  progressBg: {
    height: 10,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.full,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: COLORS.brandPrimary, borderRadius: RADIUS.full },
  sectionTitle: { fontSize: 20, fontWeight: "900", color: COLORS.textPrimary, marginBottom: SPACING.md },
  trackCard: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    borderLeftWidth: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 80,
  },
  trackTitle: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary },
  trackSub: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  trackArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
