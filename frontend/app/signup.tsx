import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../src/theme";

export default function Signup() {
  const router = useRouter();
  const { register, i18n } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const onSubmit = async () => {
    setErr("");
    if (!name || !email || !password) {
      setErr("Please fill in all fields");
      return;
    }
    if (password.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    setBusy(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace("/(tabs)/home");
    } catch (e: any) {
      setErr(e.message || "Signup failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity
            testID="back-btn"
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.title}>Join the sisterhood ✨</Text>
          <Text style={styles.subtitle}>{i18n.signup}</Text>

          <View style={styles.field}>
            <Text style={styles.label}>{i18n.name}</Text>
            <TextInput
              testID="signup-name"
              value={name}
              onChangeText={setName}
              placeholder="Thandi"
              placeholderTextColor={COLORS.inactive}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{i18n.email}</Text>
            <TextInput
              testID="signup-email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="sisi@example.com"
              placeholderTextColor={COLORS.inactive}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>{i18n.password}</Text>
            <TextInput
              testID="signup-password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={COLORS.inactive}
              style={styles.input}
            />
          </View>

          {err ? (
            <Text testID="signup-error" style={styles.error}>
              {err}
            </Text>
          ) : null}

          <TouchableOpacity
            testID="signup-submit"
            disabled={busy}
            style={[styles.primaryBtn, busy && { opacity: 0.7 }]}
            onPress={onSubmit}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>{i18n.signup}</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>{i18n.have_account}</Text>
            <TouchableOpacity testID="goto-login" onPress={() => router.replace("/login")}>
              <Text style={styles.footerLink}> {i18n.login}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: SPACING.lg, paddingTop: SPACING.md, flexGrow: 1 },
  backBtn: { width: 44, height: 44, justifyContent: "center", marginBottom: SPACING.md },
  backText: { fontSize: 32, color: COLORS.textPrimary, fontWeight: "300" },
  title: { fontSize: 32, fontWeight: "900", color: COLORS.textPrimary, marginTop: SPACING.md },
  subtitle: { fontSize: 18, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.xl },
  field: { marginBottom: SPACING.md },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.textSecondary,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 56,
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: "500",
  },
  error: { color: COLORS.error, marginTop: SPACING.sm, fontWeight: "600" },
  primaryBtn: {
    backgroundColor: COLORS.brandPrimary,
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.lg,
  },
  primaryBtnText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: SPACING.xl },
  footerText: { color: COLORS.textSecondary, fontSize: 15 },
  footerLink: { color: COLORS.brandPrimary, fontSize: 15, fontWeight: "800" },
});
