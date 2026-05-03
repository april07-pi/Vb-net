import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { X, Check, ArrowRight, Sparkles } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useAuth } from "../../src/AuthContext";
import { COLORS, RADIUS, SPACING } from "../../src/theme";

type Step =
  | { type: "text"; content: string }
  | { type: "code"; language: string; content: string }
  | { type: "quiz"; question: string; options: string[]; answer: number };

type Lesson = {
  id: string;
  title: string;
  summary: string;
  steps: Step[];
  xp_reward: number;
};

export default function LessonPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { i18n, apiFetch, refreshUser } = useAuth();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [pickedAnswer, setPickedAnswer] = useState<number | null>(null);
  const [completing, setCompleting] = useState(false);
  const [done, setDone] = useState(false);
  const [reward, setReward] = useState<{ xp: number; streak: number; new_badges: string[] } | null>(
    null
  );

  useEffect(() => {
    (async () => {
      try {
        const l = await apiFetch(`/lessons/${id}`);
        setLesson(l);
      } catch (e: any) {
        Alert.alert("Oops", e.message || "Could not load lesson");
      }
    })();
  }, [id]);

  if (!lesson) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.brandPrimary} />
      </SafeAreaView>
    );
  }

  const total = lesson.steps.length;
  const progress = ((stepIdx + 1) / total) * 100;
  const step = lesson.steps[stepIdx];
  const isLast = stepIdx === total - 1;

  const goNext = async () => {
    if (step.type === "quiz" && pickedAnswer === null) {
      Alert.alert("Pick an answer 💖");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isLast) {
      setCompleting(true);
      try {
        const res = await apiFetch("/lessons/complete", {
          method: "POST",
          body: JSON.stringify({ lesson_id: lesson.id }),
        });
        setReward({
          xp: res.xp_gained,
          streak: res.streak,
          new_badges: res.new_badges || [],
        });
        setDone(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await refreshUser();
      } catch (e: any) {
        Alert.alert("Error", e.message);
      } finally {
        setCompleting(false);
      }
    } else {
      setStepIdx((i) => i + 1);
      setPickedAnswer(null);
    }
  };

  if (done && reward) {
    return (
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <View style={styles.doneWrap}>
          <View style={styles.doneEmoji}>
            <Sparkles color="#fff" size={48} />
          </View>
          <Text style={styles.doneTitle}>{i18n.lesson_complete} 🎉</Text>
          <Text style={styles.doneSub}>You're amazing, sisi!</Text>

          <View style={styles.rewardCard}>
            <Text style={styles.rewardItem}>+{reward.xp} XP</Text>
            <Text style={styles.rewardSub}>🔥 {reward.streak} day streak</Text>
            {reward.new_badges.length > 0 && (
              <Text style={styles.rewardBadge}>
                ✨ New badge{reward.new_badges.length > 1 ? "s" : ""}: {reward.new_badges.join(", ")}
              </Text>
            )}
          </View>

          <TouchableOpacity
            testID="back-home-btn"
            style={styles.primaryBtn}
            onPress={() => router.replace("/(tabs)/home")}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Back to Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            testID="next-lesson-btn"
            style={styles.outlineBtn}
            onPress={() => router.replace("/(tabs)/lessons")}
            activeOpacity={0.85}
          >
            <Text style={styles.outlineBtnText}>More Lessons</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          testID="close-lesson"
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <X color={COLORS.textPrimary} size={22} />
        </TouchableOpacity>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>
          {stepIdx + 1}/{total}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <Text style={styles.lessonTitle}>{lesson.title}</Text>

        {step.type === "text" && (
          <Text testID="step-text" style={styles.text}>
            {step.content}
          </Text>
        )}

        {step.type === "code" && (
          <View testID="step-code" style={styles.codeBlock}>
            <Text style={styles.codeLang}>{step.language}</Text>
            <Text style={styles.codeText}>{step.content}</Text>
          </View>
        )}

        {step.type === "quiz" && (
          <View testID="step-quiz">
            <Text style={styles.quizQuestion}>{step.question}</Text>
            {step.options.map((opt, i) => {
              const picked = pickedAnswer === i;
              const isCorrect = pickedAnswer !== null && i === step.answer;
              const isWrongPick = picked && i !== step.answer;
              return (
                <TouchableOpacity
                  key={i}
                  testID={`quiz-option-${i}`}
                  disabled={pickedAnswer !== null}
                  style={[
                    styles.option,
                    picked && styles.optionPicked,
                    isCorrect && styles.optionCorrect,
                    isWrongPick && styles.optionWrong,
                  ]}
                  onPress={() => {
                    setPickedAnswer(i);
                    if (i === step.answer) {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    } else {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                    }
                  }}
                  activeOpacity={0.85}
                >
                  <Text
                    style={[
                      styles.optionText,
                      (isCorrect || isWrongPick) && { color: "#fff", fontWeight: "800" },
                    ]}
                  >
                    {opt}
                  </Text>
                  {isCorrect && <Check color="#fff" size={20} />}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          testID="lesson-next-btn"
          disabled={completing}
          style={[styles.primaryBtn, completing && { opacity: 0.7 }]}
          activeOpacity={0.85}
          onPress={goNext}
        >
          {completing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.primaryBtnText}>
                {isLast ? i18n.complete_lesson : i18n.next_step}
              </Text>
              <ArrowRight color="#fff" size={20} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    gap: SPACING.md,
  },
  closeBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: COLORS.bgTertiary,
    borderRadius: RADIUS.full,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: COLORS.brandPrimary, borderRadius: RADIUS.full },
  progressText: { fontSize: 13, fontWeight: "800", color: COLORS.textSecondary, minWidth: 40 },
  body: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  lessonTitle: { fontSize: 28, fontWeight: "900", color: COLORS.textPrimary, marginBottom: SPACING.lg },
  text: { fontSize: 17, lineHeight: 26, color: COLORS.textPrimary },
  codeBlock: {
    backgroundColor: COLORS.codeBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  codeLang: {
    color: COLORS.brandSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  codeText: {
    color: "#FCFCFC",
    fontFamily: "Menlo",
    fontSize: 14,
    lineHeight: 22,
  },
  quizQuestion: { fontSize: 19, fontWeight: "800", color: COLORS.textPrimary, marginBottom: SPACING.md },
  option: {
    backgroundColor: COLORS.bgSecondary,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 2,
    borderColor: COLORS.border,
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  optionPicked: { borderColor: COLORS.brandPrimary },
  optionCorrect: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  optionWrong: { backgroundColor: COLORS.error, borderColor: COLORS.error },
  optionText: { fontSize: 16, color: COLORS.textPrimary, fontWeight: "600", flex: 1 },
  footer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  primaryBtn: {
    backgroundColor: COLORS.brandPrimary,
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: SPACING.sm,
  },
  primaryBtnText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  outlineBtn: {
    minHeight: 56,
    borderRadius: RADIUS.xxl,
    borderWidth: 2,
    borderColor: COLORS.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: SPACING.md,
  },
  outlineBtnText: { color: COLORS.brandPrimary, fontSize: 17, fontWeight: "800" },
  doneWrap: { flex: 1, padding: SPACING.lg, alignItems: "center", justifyContent: "center" },
  doneEmoji: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.lg,
    shadowColor: COLORS.brandPrimary,
    shadowOpacity: 0.4,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  doneTitle: { fontSize: 28, fontWeight: "900", color: COLORS.textPrimary, textAlign: "center" },
  doneSub: { fontSize: 17, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.lg },
  rewardCard: {
    width: "100%",
    backgroundColor: COLORS.brandPrimaryLight,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    alignItems: "center",
    marginBottom: SPACING.xl,
  },
  rewardItem: { fontSize: 32, fontWeight: "900", color: COLORS.brandPrimary },
  rewardSub: { fontSize: 16, color: COLORS.textPrimary, marginTop: SPACING.xs, fontWeight: "700" },
  rewardBadge: { fontSize: 14, color: COLORS.textPrimary, marginTop: SPACING.sm, fontWeight: "700" },
});
