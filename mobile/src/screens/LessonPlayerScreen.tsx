import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Props = {
  lessonId: string;
  onBack: () => void;
  onMarkComplete: () => void;
};

export function LessonPlayerScreen({ lessonId, onBack, onMarkComplete }: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.back}>
        <Text style={styles.link}>← Outline</Text>
      </Pressable>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.videoPlaceholder}>
          <Text style={styles.videoLabel}>Video player (native / embed)</Text>
        </View>
        <Text style={styles.title}>Lesson {lessonId}</Text>
        <Text style={styles.content}>
          Lesson HTML and resources will render here once the mobile lesson API is wired.
        </Text>
        <Pressable style={styles.button} onPress={onMarkComplete}>
          <Text style={styles.buttonText}>Mark complete</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f7f8fa", paddingTop: 56 },
  back: { paddingHorizontal: 20, marginBottom: 8 },
  link: { color: "#0f3d2e", fontWeight: "600" },
  body: { paddingHorizontal: 20, paddingBottom: 40 },
  videoPlaceholder: {
    aspectRatio: 16 / 9,
    backgroundColor: "#0f172a",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  videoLabel: { color: "#94a3b8", fontSize: 13 },
  title: { fontSize: 22, fontWeight: "800", marginBottom: 10 },
  content: { fontSize: 15, lineHeight: 22, color: "#334155", marginBottom: 24 },
  button: {
    backgroundColor: "#0f3d2e",
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
