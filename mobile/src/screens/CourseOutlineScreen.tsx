import { useEffect, useState } from "react";
import * as Linking from "expo-linking";
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from "react-native";
import type { MobileCourseOutline, MobileOutlineStep } from "../../../types/mobile-course-outline";
import { useAuth } from "../auth/AuthContext";
import { apiFetch, webAppUrl } from "../lib/api";
import { ScreenHeader } from "../ui/ScreenHeader";
import { colors, radius, spacing } from "../ui/theme";

type Props = { courseId: string; onBack: () => void; onOpenLesson: (lessonId: string) => void };

export function CourseOutlineScreen({ courseId, onBack, onOpenLesson }: Props) {
  const { session } = useAuth();
  const token = session?.access_token;
  const [outline, setOutline] = useState<MobileCourseOutline | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [linkError, setLinkError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(undefined);
      try {
        const response = await apiFetch(
          `/api/mobile/courses/${encodeURIComponent(courseId)}/player`,
          {
            accessToken: token,
            signal: controller.signal,
          }
        );
        if (!response.ok) {
          const failure = await response.json().catch(() => null);
          throw new Error(failure?.error || "The course outline could not be loaded.");
        }
        const result: MobileCourseOutline = await response.json();
        if (!controller.signal.aborted) setOutline(result);
      } catch (failure) {
        if (!controller.signal.aborted) {
          setOutline(null);
          setError(
            failure instanceof Error ? failure.message : "The course outline could not be loaded."
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [courseId, revision, token]);

  function refresh() {
    setLinkError(false);
    setRevision((current) => current + 1);
  }

  async function openStep(step: MobileOutlineStep) {
    setLinkError(false);
    if (step.kind === "lesson" && step.contentId) {
      onOpenLesson(step.contentId);
      return;
    }
    try {
      const url = new URL(webAppUrl(step.href));
      url.searchParams.set("from", "app");
      await Linking.openURL(url.toString());
    } catch {
      setLinkError(true);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.back}>
          <Text style={styles.action}>← My Learning</Text>
        </Pressable>
        <ScreenHeader
          title={outline?.title ?? "Course outline"}
          description={
            outline && outline.stepCount > 0
              ? `${outline.completedCount} of ${outline.stepCount} steps complete`
              : undefined
          }
        />
      </View>

      {outline ? (
        <SectionList<MobileOutlineStep, MobileCourseOutline["sections"][number]>
          sections={outline.sections}
          keyExtractor={(step) => step.key}
          contentContainerStyle={styles.list}
          stickySectionHeadersEnabled={false}
          refreshing={loading}
          onRefresh={refresh}
          ListHeaderComponent={
            outline.stepCount > 0 ? (
              <Text style={styles.hint}>
                Quizzes open in your browser. Pull down to refresh your progress.
              </Text>
            ) : undefined
          }
          ListEmptyComponent={
            <Text style={styles.hint}>This course has no learning steps yet.</Text>
          }
          renderSectionHeader={({ section }) => (
            <Text accessibilityRole="header" style={styles.section}>
              {section.title}
            </Text>
          )}
          renderItem={({ item }) => {
            const kind = item.kind === "lesson" ? "Lesson" : "Quiz";
            const status = item.locked ? "Locked" : item.completed ? "Completed" : "Available";
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: item.locked || loading }}
                accessibilityLabel={`${item.title}, ${kind}, ${status}`}
                accessibilityHint={!item.locked && item.kind === "quiz" ? "Opens in your browser" : undefined}
                disabled={item.locked || loading}
                onPress={() => void openStep(item)}
                style={({ pressed }) => [
                  styles.row,
                  item.nested && styles.nested,
                  (pressed || item.locked) && styles.muted,
                ]}
              >
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.hint}>
                  {kind} · {status}
                </Text>
              </Pressable>
            );
          }}
        />
      ) : loading ? (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Loading outline" />
      ) : (
        <View style={styles.header}>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <Pressable accessibilityRole="button" style={styles.back} onPress={refresh}>
            <Text style={styles.action}>Try again</Text>
          </Pressable>
        </View>
      )}
      {linkError ? (
        <Text accessibilityRole="alert" style={[styles.error, styles.header]}>
          Could not open the browser. Try opening the lesson again.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56 },
  header: { paddingHorizontal: spacing.lg },
  back: { alignSelf: "flex-start", minHeight: 48, justifyContent: "center" },
  action: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  section: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  row: {
    minHeight: 48,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  nested: { marginLeft: spacing.lg },
  muted: { backgroundColor: colors.surfaceMuted },
  rowTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  hint: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  error: { color: colors.error, paddingBottom: spacing.sm },
});
