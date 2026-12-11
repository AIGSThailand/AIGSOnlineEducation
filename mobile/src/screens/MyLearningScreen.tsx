import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "../lib/useFocusEffect";
import { useAuth } from "../auth/AuthContext";
import { fetchEnrolledCourses } from "../lib/enrollments";
import type { EnrolledCourse } from "../types/learning";
import { ScreenHeader } from "../ui/ScreenHeader";
import { colors, radius, spacing } from "../ui/theme";

type Props = {
  onOpenCourse: (courseId: string) => void;
};

export function MyLearningScreen({ onOpenCourse }: Props) {
  const { user, signOut } = useAuth();
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError(null);
    try {
      const rows = await fetchEnrolledCourses(user.id);
      setCourses(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load courses");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ScreenHeader
          title="My Learning"
          description={user?.email}
          action={
            <Pressable
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
              onPress={() => void signOut()}
            >
              <Text style={styles.actionText}>Sign out</Text>
            </Pressable>
          }
        />
      </View>

      {loading ? (
        <ActivityIndicator
          style={styles.center}
          color={colors.primary}
          accessibilityLabel="Loading courses"
        />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.primary}
              colors={[colors.primary]}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
            />
          }
          ListHeaderComponent={
            error ? (
              <View style={styles.card}>
                <Text accessibilityRole="alert" style={styles.error}>
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.retry, pressed && styles.retryPressed]}
                  onPress={() => {
                    setLoading(true);
                    void load();
                  }}
                >
                  <Text style={styles.retryText}>Try again</Text>
                </Pressable>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            error ? undefined : (
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.cardTitle}>
                  No enrolled courses yet
                </Text>
                <Text style={styles.empty}>
                  Enroll through the web catalog, then pull to refresh.
                </Text>
              </View>
            )
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.resumeLabel ?? "Open course"}, ${item.title}`}
              accessibilityHint="Opens the course outline"
              style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              onPress={() => onOpenCourse(item.id)}
            >
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardMeta}>{item.resumeLabel ?? "Open course"}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56 },
  header: { paddingHorizontal: spacing.lg },
  secondaryAction: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionText: { color: colors.primary, fontSize: 14, fontWeight: "600" },
  pressed: { backgroundColor: colors.surfaceMuted },
  retry: {
    alignSelf: "flex-start",
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radius.control,
    backgroundColor: colors.primary,
  },
  retryPressed: { backgroundColor: colors.primaryPressed },
  retryText: { color: colors.card, fontSize: 14, fontWeight: "700" },
  center: { marginTop: spacing.xxl },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  empty: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: spacing.sm },
  cardMeta: { fontSize: 14, fontWeight: "600", color: colors.primary },
});
