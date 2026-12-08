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
        <View style={styles.headerText}>
          <Text style={styles.title}>My Learning</Text>
          {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
        </View>
        <Pressable onPress={() => void signOut()}>
          <Text style={styles.link}>Sign out</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.center} color="#0f3d2e" />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void load();
              }}
            />
          }
          ListHeaderComponent={
            error ? <Text style={styles.error}>{error}</Text> : undefined
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No enrolled courses yet. Enroll on the web catalog, then pull to refresh.
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => onOpenCourse(item.id)}>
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
  container: { flex: 1, backgroundColor: "#f7f8fa", paddingTop: 56 },
  header: {
    paddingHorizontal: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  headerText: { flex: 1, paddingRight: 12 },
  title: { fontSize: 24, fontWeight: "800" },
  email: { marginTop: 4, fontSize: 13, color: "#5b6472" },
  link: { color: "#0f3d2e", fontWeight: "600", marginTop: 4 },
  center: { marginTop: 40 },
  list: { paddingHorizontal: 20, paddingBottom: 40, flexGrow: 1 },
  error: { color: "#b91c1c", marginBottom: 12, fontSize: 14 },
  empty: { marginTop: 24, fontSize: 14, color: "#5b6472", lineHeight: 20 },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: "700", marginBottom: 6 },
  cardMeta: { fontSize: 13, color: "#5b6472" },
});
