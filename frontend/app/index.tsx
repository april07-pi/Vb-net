import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../src/theme";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1675250719891-37d4747c9e3d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2OTV8MHwxfHNlYXJjaHwxfHxhZnJpY2FuJTIwd29tZW4lMjBjb2RpbmclMjBsYXB0b3B8ZW58MHx8fHwxNzc3ODE2NzM0fDA&ixlib=rb-4.1.0&q=85";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "zu", label: "isiZulu" },
  { code: "xh", label: "isiXhosa" },
];

export default function Index() {
  const router = useRouter();
  const { loading, user, language, setLanguage, i18n } = useAuth();
  const [busy, setBusy] = useState(false);

  // While checking auth, render splash
  if (loading) {
    return (
      <View testID="splash-loader" style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
      </View>
    );
  }

  // Authenticated → go to tabs
  if (user) {
    setTimeout(() => router.replace("/(tabs)/home"), 0);
    return (
      <View style={styles.splash}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
      </View>
    );
  }

  const handleLanguageChange = async (code: string) => {
    setBusy(true);
    await setLanguage(code);
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.imageWrap}>
          <Image source={{ uri: HERO_IMAGE }} style={styles.image} />
          <View style={styles.imageOverlay} />
        </View>

        <View style={styles.content}>
          <Text testID="brand-title" style={styles.brand}>
            {i18n.app_name}
          </Text>
          <Text style={styles.tagline}>{i18n.tagline}</Text>

          <Text style={styles.sectionLabel}>{i18n.choose_language}</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map((l) => {
              const active = language === l.code;
              return (
                <TouchableOpacity
                  key={l.code}
                  testID={`lang-${l.code}`}
                  disabled={busy}
                  onPress={() => handleLanguageChange(l.code)}
                  style={[styles.langChip, active && styles.langChipActive]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[styles.langChipText, active && styles.langChipTextActive]}
                  >
                    {l.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            testID="cta-signup"
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/signup")}
          >
            <Text style={styles.primaryBtnText}>{i18n.start_learning}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            testID="cta-login"
            style={styles.outlineBtn}
            activeOpacity={0.85}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.outlineBtnText}>{i18n.login}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" },
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1 },
  imageWrap: { width: "100%", height: 360, position: "relative" },
  image: { width: "100%", height: "100%", resizeMode: "cover" },
  imageOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 100,
    backgroundColor: COLORS.bg,
    opacity: 0.001,
  },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  brand: {
    fontSize: 40,
    fontWeight: "900",
    color: COLORS.brandPrimary,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: 18,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xl,
    lineHeight: 26,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: SPACING.sm,
  },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  langChip: {
    backgroundColor: COLORS.bgTertiary,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    justifyContent: "center",
    borderRadius: RADIUS.full,
  },
  langChipActive: { backgroundColor: COLORS.brandPrimary },
  langChipText: { color: COLORS.textPrimary, fontWeight: "600", fontSize: 15 },
  langChipTextActive: { color: COLORS.textInverse },
  primaryBtn: {
    backgroundColor: COLORS.brandPrimary,
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
    shadowColor: COLORS.brandPrimary,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryBtnText: { color: COLORS.textInverse, fontSize: 17, fontWeight: "800" },
  outlineBtn: {
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    borderWidth: 2,
    borderColor: COLORS.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  outlineBtnText: { color: COLORS.brandPrimary, fontSize: 17, fontWeight: "800" },
});
