import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Award, Flame, Star, BookCheck, LogOut, Globe } from "lucide-react-native";
import { useAuth } from "../../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

const COMMUNITY_BANNER =
  "https://images.unsplash.com/photo-1633504885008-f8fed592a06a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2OTV8MHwxfHNlYXJjaHwyfHxhZnJpY2FuJTIwd29tZW4lMjBjb2RpbmclMjBsYXB0b3B8ZW58MHx8fHwxNzc3ODE2NzM0fDA&ixlib=rb-4.1.0&q=85";

const BADGE_INFO: Record<string, { label: string; color: string; icon: any }> = {
  first_lesson: { label: "First Step", color: COLORS.brandPrimary, icon: BookCheck },
  five_lessons: { label: "5 Lessons!", color: COLORS.brandSecondary, icon: Star },
  streak_3: { label: "3-Day Flame", color: "#FF8A00", icon: Flame },
  streak_7: { label: "Week Warrior", color: COLORS.brandTertiary, icon: Flame },
};

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zu", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
];

export default function Profile() {
  const router = useRouter();
  const { user, i18n, apiFetch, logout, language, setLanguage } = useAuth();
  const [progress, setProgress] = useState<any>(null);

  const load = async () => {
    try {
      const p = await apiFetch("/progress");
      setProgress(p);
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const xp = progress?.xp ?? user?.xp ?? 0;
  const streak = progress?.streak ?? user?.streak ?? 0;
  const level = progress?.level?.level ?? 1;
  const badges: string[] = progress?.badges || user?.badges || [];
  const completedCount = (progress?.completed_lessons || user?.completed_lessons || []).length;

  const onLogout = () => {
    Alert.alert("Logout", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.heroWrap}>
          <Image source={{ uri: COMMUNITY_BANNER }} style={styles.hero} />
          <View style={styles.heroOverlay} />
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>
              {user?.name?.[0]?.toUpperCase() || "K"}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text testID="profile-name" style={styles.name}>
            {user?.name}
          </Text>
          <Text style={styles.email}>{user?.email}</Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Flame color={COLORS.brandPrimary} size={22} />
              <Text style={styles.statValue}>{streak}</Text>
              <Text style={styles.statLabel}>{i18n.streak}</Text>
            </View>
            <View style={styles.stat}>
              <Star color={COLORS.brandSecondary} size={22} />
              <Text style={styles.statValue}>{xp}</Text>
              <Text style={styles.statLabel}>{i18n.xp}</Text>
            </View>
            <View style={styles.stat}>
              <BookCheck color={COLORS.brandTertiary} size={22} />
              <Text style={styles.statValue}>{completedCount}</Text>
              <Text style={styles.statLabel}>{i18n.completed}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>{i18n.badges}</Text>
          {badges.length === 0 ? (
            <View style={styles.emptyCard}>
              <Award color={COLORS.inactive} size={32} />
              <Text style={styles.emptyText}>
                Complete your first lesson to earn a badge!
              </Text>
            </View>
          ) : (
            <View style={styles.badgeRow}>
              {badges.map((b) => {
                const info = BADGE_INFO[b];
                if (!info) return null;
                const Icon = info.icon;
                return (
                  <View key={b} testID={`badge-${b}`} style={styles.badge}>
                    <View style={[styles.badgeIcon, { backgroundColor: info.color }]}>
                      <Icon color="#fff" size={22} />
                    </View>
                    <Text style={styles.badgeLabel}>{info.label}</Text>
                  </View>
                );
              })}
            </View>
          )}

          <Text style={styles.sectionTitle}>Language</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map((l) => {
              const active = language === l.code;
              return (
                <TouchableOpacity
                  key={l.code}
                  testID={`profile-lang-${l.code}`}
                  onPress={() => setLanguage(l.code)}
                  style={[styles.langChip, active && styles.langChipActive]}
                  activeOpacity={0.85}
                >
                  <Globe color={active ? "#fff" : COLORS.textPrimary} size={14} />
                  <Text
                    style={[
                      styles.langChipText,
                      active && { color: "#fff" },
                    ]}
                  >
                    {l.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            testID="logout-btn"
            style={styles.logoutBtn}
            activeOpacity={0.85}
            onPress={onLogout}
          >
            <LogOut color={COLORS.error} size={18} />
            <Text style={styles.logoutText}>{i18n.logout}</Text>
          </TouchableOpacity>

          <View style={{ height: SPACING.xxl }} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { paddingBottom: SPACING.xxl },
  heroWrap: { width: "100%", height: 160, position: "relative" },
  hero: { width: "100%", height: "100%", resizeMode: "cover" },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(45,36,34,0.25)",
  },
  avatarCircle: {
    position: "absolute",
    bottom: -40,
    left: SPACING.lg,
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 4,
    borderColor: COLORS.bg,
  },
  avatarInitial: { color: "#fff", fontSize: 38, fontWeight: "900" },
  body: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.xl + SPACING.md },
  name: { fontSize: 26, fontWeight: "900", color: COLORS.textPrimary },
  email: { fontSize: 14, color: COLORS.textSecondary, marginTop: 2 },
  statsRow: {
    flexDirection: "row",
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.xl,
    marginTop: SPACING.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stat: { flex: 1, alignItems: "center", gap: 4 },
  statValue: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary },
  statLabel: { fontSize: 11, color: COLORS.textSecondary, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  sectionTitle: { fontSize: 18, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  emptyCard: {
    backgroundColor: COLORS.bgSecondary,
    padding: SPACING.lg,
    borderRadius: RADIUS.xl,
    alignItems: "center",
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { color: COLORS.textSecondary, textAlign: "center", fontSize: 14 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.md },
  badge: { alignItems: "center", width: 80 },
  badgeIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  badgeLabel: { fontSize: 11, fontWeight: "700", color: COLORS.textPrimary, textAlign: "center" },
  langRow: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  langChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.bgSecondary,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langChipActive: { backgroundColor: COLORS.brandPrimary, borderColor: COLORS.brandPrimary },
  langChipText: { color: COLORS.textPrimary, fontWeight: "700", fontSize: 14 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    marginTop: SPACING.xl,
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    borderWidth: 2,
    borderColor: COLORS.error,
  },
  logoutText: { color: COLORS.error, fontWeight: "800", fontSize: 16 },
});
