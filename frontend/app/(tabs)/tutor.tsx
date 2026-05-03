import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Send } from "lucide-react-native";
import { useAuth } from "../../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

const TUTOR_AVATAR =
  "https://static.prod-images.emergentagent.com/jobs/4814f62a-7ab2-4a05-a99a-027f46c64ee6/images/394622c8cec3a1739b9978e5a24b45d59119223026f70ea4d6985fb3fa9eeb2c.png";

type Msg = { role: "user" | "assistant"; text: string; id: string };

export default function Tutor() {
  const { i18n, apiFetch } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", text: i18n.tutor_intro, id: "intro" },
  ]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  // Update intro when i18n changes
  useEffect(() => {
    setMessages((m) =>
      m[0]?.id === "intro" ? [{ role: "assistant", text: i18n.tutor_intro, id: "intro" }, ...m.slice(1)] : m
    );
  }, [i18n.tutor_intro]);

  const send = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const userMsg: Msg = { role: "user", text, id: `u-${Date.now()}` };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      const res = await apiFetch("/tutor/chat", {
        method: "POST",
        body: JSON.stringify({ session_id: sessionId, message: text }),
      });
      setSessionId(res.session_id);
      setMessages((m) => [...m, { role: "assistant", text: res.reply, id: `a-${Date.now()}` }]);
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "Eish, I'm having trouble right now. Try again?", id: `e-${Date.now()}` },
      ]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Image source={{ uri: TUTOR_AVATAR }} style={styles.avatar} />
        <View>
          <Text style={styles.title}>Sis Kode</Text>
          <Text style={styles.subtitle}>{i18n.ask_sis_kode}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.thread}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((m) => (
            <View
              key={m.id}
              testID={`msg-${m.role}`}
              style={[styles.bubble, m.role === "user" ? styles.bubbleUser : styles.bubbleAi]}
            >
              <Text style={[styles.bubbleText, m.role === "user" && { color: "#fff" }]}>
                {m.text}
              </Text>
            </View>
          ))}
          {sending && (
            <View style={[styles.bubble, styles.bubbleAi]}>
              <ActivityIndicator color={COLORS.brandPrimary} />
            </View>
          )}
        </ScrollView>

        <View style={styles.inputRow}>
          <TextInput
            testID="tutor-input"
            value={input}
            onChangeText={setInput}
            placeholder={i18n.type_message}
            placeholderTextColor={COLORS.inactive}
            style={styles.input}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            testID="tutor-send"
            disabled={sending || !input.trim()}
            style={[styles.sendBtn, (!input.trim() || sending) && { opacity: 0.5 }]}
            onPress={send}
            activeOpacity={0.85}
          >
            <Send color="#fff" size={20} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.brandPrimaryLight },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, fontWeight: "500" },
  thread: { padding: SPACING.lg, gap: SPACING.sm },
  bubble: { maxWidth: "82%", padding: SPACING.md, borderRadius: RADIUS.xl },
  bubbleAi: {
    backgroundColor: COLORS.bgSecondary,
    alignSelf: "flex-start",
    borderTopLeftRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bubbleUser: {
    backgroundColor: COLORS.brandPrimary,
    alignSelf: "flex-end",
    borderTopRightRadius: RADIUS.sm,
  },
  bubbleText: { fontSize: 15, color: COLORS.textPrimary, lineHeight: 22 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: SPACING.md,
    gap: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bgSecondary,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm + 4,
    paddingBottom: SPACING.sm + 4,
    minHeight: 48,
    maxHeight: 120,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
});
