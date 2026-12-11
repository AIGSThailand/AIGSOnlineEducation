import { useEffect, useRef, useState } from "react";
import { useEvent } from "expo";
import * as Linking from "expo-linking";
import { VideoView, useVideoPlayer } from "expo-video";
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { MobileLesson } from "../../../types/mobile-lesson";
import { useAuth } from "../auth/AuthContext";
import { apiFetch, webAppUrl } from "../lib/api";
import { ScreenHeader } from "../ui/ScreenHeader";
import { colors, radius, spacing } from "../ui/theme";

type Props = { courseId: string; lessonId: string; onBack: () => void };

function LessonVideo({ video }: { video: NonNullable<MobileLesson["video"]> }) {
  const player = useVideoPlayer({ uri: video.url, contentType: video.hls ? "hls" : "progressive" });
  const { status } = useEvent(player, "statusChange", { status: player.status });
  return status === "error" ? (
    <Text accessibilityRole="alert" style={styles.error}>Video could not play. Open the lesson on the website.</Text>
  ) : (
    <VideoView player={player} style={styles.video} nativeControls fullscreenOptions={{ enable: true }} />
  );
}

export function LessonPlayerScreen({ courseId, lessonId, onBack }: Props) {
  const { session } = useAuth();
  const token = session?.access_token;
  const endpoint = `/api/mobile/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`;
  const [lesson, setLesson] = useState<MobileLesson>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const [revision, setRevision] = useState(0);
  const returningFromWebsite = useRef(false);
  const savingProgress = useRef(false);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active" && returningFromWebsite.current) {
        returningFromWebsite.current = false;
        setRevision((value) => value + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    setError(undefined);

    async function load() {
      try {
        const response = await apiFetch(endpoint, { accessToken: token, signal: controller.signal });
        if (!response.ok) {
          const failure = await response.json().catch(() => null);
          throw new Error(failure?.error || "The lesson could not be loaded.");
        }
        const result: MobileLesson = await response.json();
        if (!controller.signal.aborted) {
          setLesson((current) => savingProgress.current && current ? current : result);
        }
      } catch (failure) {
        if (controller.signal.aborted) return;
        setLesson(undefined);
        setError(failure instanceof Error ? failure.message : "The lesson could not be loaded.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [endpoint, revision, token]);

  async function completeLesson() {
    if (!token || savingProgress.current || loading || !lesson?.canComplete || lesson.completed) return;
    savingProgress.current = true;
    setSaving(true);
    setError(undefined);
    try {
      const response = await apiFetch(endpoint, { accessToken: token, method: "POST" });
      const result = await response.json();
      if (!response.ok || result.completed !== true) {
        throw new Error(result.error || "Progress could not be saved. Try again.");
      }
      setLesson((current) => current && { ...current, completed: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Progress could not be saved. Try again.");
    } finally {
      savingProgress.current = false;
      setSaving(false);
    }
  }

  async function openWebsite(href: string) {
    if (savingProgress.current) return;
    try {
      const url = new URL(webAppUrl(href));
      url.searchParams.set("from", "app");
      returningFromWebsite.current = true;
      await Linking.openURL(url.toString());
    } catch {
      returningFromWebsite.current = false;
      setError("Could not open the browser. Try again.");
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" style={styles.touch} onPress={onBack}>
          <Text style={styles.link}>‹ Course outline</Text>
        </Pressable>
        <ScreenHeader title={lesson?.title ?? "Lesson"} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {lesson ? (
          <>
            {lesson.video ? <LessonVideo video={lesson.video} /> : null}
            {lesson.hasVideo && !lesson.video ? <Text style={styles.note}>This video plays on the website.</Text> : null}
            {lesson.paragraphs.map((paragraph, index) => (
              <Text key={index} style={styles.paragraph}>{paragraph}</Text>
            ))}
            {lesson.completed ? (
              <Text accessibilityLiveRegion="polite" style={styles.completed}>Lesson completed</Text>
            ) : lesson.canComplete ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: loading || saving, busy: saving }}
                disabled={loading || saving}
                style={[styles.button, (loading || saving) && styles.disabled]}
                onPress={() => void completeLesson()}
              >
                <Text style={styles.buttonText}>{saving ? "Saving progress…" : "Mark as complete"}</Text>
              </Pressable>
            ) : (
              <Text style={styles.note}>Finish this lesson on the website to meet its completion requirements.</Text>
            )}
            <Pressable accessibilityRole="link" disabled={saving} style={styles.touch} onPress={() => void openWebsite(lesson.href)}>
              <Text style={styles.link}>Open lesson on website</Text>
            </Pressable>
          </>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} accessibilityLabel="Loading lesson" />
        ) : (
          <Pressable accessibilityRole="button" style={styles.touch} onPress={() => setRevision((value) => value + 1)}>
            <Text style={styles.link}>Try again</Text>
          </Pressable>
        )}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56 },
  header: { paddingHorizontal: spacing.lg },
  content: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  touch: { alignSelf: "flex-start", minHeight: 48, justifyContent: "center" },
  link: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  video: { width: "100%", aspectRatio: 16 / 9, borderRadius: radius.card, backgroundColor: "#000" },
  paragraph: { color: colors.text, fontSize: 16, lineHeight: 25 },
  note: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  completed: { color: colors.text, fontSize: 16, fontWeight: "700", marginTop: spacing.sm },
  button: {
    minHeight: 48,
    marginTop: spacing.sm,
    borderRadius: radius.control,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
    backgroundColor: colors.primary,
  },
  disabled: { opacity: 0.6 },
  buttonText: { color: colors.card, fontSize: 16, fontWeight: "700" },
  error: { color: colors.error, fontSize: 15 },
});
