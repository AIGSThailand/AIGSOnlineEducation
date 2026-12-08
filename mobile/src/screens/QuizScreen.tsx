import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  quizId: string;
  onBack: () => void;
};

export function QuizScreen({ quizId, onBack }: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} style={styles.back}>
        <Text style={styles.link}>← Outline</Text>
      </Pressable>
      <Text style={styles.title}>Quiz {quizId}</Text>
      <Text style={styles.hint}>
        Start / submit will call the same quiz rules as the web player once the API exists.
      </Text>
      <Pressable style={styles.button} disabled>
        <Text style={styles.buttonText}>Start attempt (soon)</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f7f8fa", paddingTop: 56, paddingHorizontal: 20 },
  back: { marginBottom: 8 },
  link: { color: "#0f3d2e", fontWeight: "600" },
  title: { fontSize: 22, fontWeight: "800", marginBottom: 8 },
  hint: { fontSize: 14, color: "#5b6472", lineHeight: 20, marginBottom: 24 },
  button: {
    backgroundColor: "#94a3b8",
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
