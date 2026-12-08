import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import type { PlayerStep } from "../types/learning";

const PLACEHOLDER: PlayerStep[] = [
  { key: "lesson:1", kind: "lesson", contentId: "1", title: "Welcome lesson", completed: false },
  { key: "quiz:1", kind: "quiz", contentId: "1", title: "Check-in quiz", locked: true },
];

type Props = {
  courseId: string;
  onBack: () => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenQuiz: (quizId: string) => void;
};

export function CourseOutlineScreen({
  courseId,
  onBack,
  onOpenLesson,
  onOpenQuiz,
}: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.back}>
        <Text style={styles.link}>← My Learning</Text>
      </Pressable>
      <Text style={styles.title}>Course outline</Text>
      <Text style={styles.hint}>Course {courseId} — player tree from API later.</Text>
      <FlatList
        data={PLACEHOLDER}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.row, item.locked && styles.locked]}
            disabled={item.locked}
            onPress={() => {
              if (item.kind === "lesson") onOpenLesson(item.contentId);
              else onOpenQuiz(item.contentId);
            }}
          >
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.rowMeta}>
              {item.kind}
              {item.locked ? " · locked" : ""}
              {item.completed ? " · done" : ""}
            </Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f7f8fa", paddingTop: 56 },
  back: { paddingHorizontal: 20, marginBottom: 8 },
  link: { color: "#0f3d2e", fontWeight: "600" },
  title: { fontSize: 22, fontWeight: "800", paddingHorizontal: 20 },
  hint: {
    paddingHorizontal: 20,
    marginTop: 6,
    marginBottom: 12,
    color: "#5b6472",
    fontSize: 13,
  },
  list: { paddingHorizontal: 20, paddingBottom: 40 },
  row: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    marginBottom: 10,
  },
  locked: { opacity: 0.5 },
  rowTitle: { fontSize: 15, fontWeight: "700" },
  rowMeta: { marginTop: 4, fontSize: 12, color: "#5b6472", textTransform: "capitalize" },
});
