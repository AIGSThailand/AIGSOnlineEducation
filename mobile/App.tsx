import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { LoginScreen } from "./src/screens/LoginScreen";
import { MyLearningScreen } from "./src/screens/MyLearningScreen";
import { CourseOutlineScreen } from "./src/screens/CourseOutlineScreen";
import { LessonPlayerScreen } from "./src/screens/LessonPlayerScreen";
import { QuizScreen } from "./src/screens/QuizScreen";

type Route =
  | { name: "learning" }
  | { name: "outline"; courseId: string }
  | { name: "lesson"; courseId: string; lessonId: string }
  | { name: "quiz"; courseId: string; quizId: string };

function RootNavigator() {
  const { session, loading } = useAuth();
  const [route, setRoute] = useState<Route>({ name: "learning" });

  if (loading) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color="#0f3d2e" />
      </View>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <>
      {route.name === "learning" ? (
        <MyLearningScreen
          onOpenCourse={(courseId) => setRoute({ name: "outline", courseId })}
        />
      ) : null}
      {route.name === "outline" ? (
        <CourseOutlineScreen
          courseId={route.courseId}
          onBack={() => setRoute({ name: "learning" })}
          onOpenLesson={(lessonId) =>
            setRoute({ name: "lesson", courseId: route.courseId, lessonId })
          }
          onOpenQuiz={(quizId) =>
            setRoute({ name: "quiz", courseId: route.courseId, quizId })
          }
        />
      ) : null}
      {route.name === "lesson" ? (
        <LessonPlayerScreen
          lessonId={route.lessonId}
          onBack={() => setRoute({ name: "outline", courseId: route.courseId })}
          onMarkComplete={() =>
            setRoute({ name: "outline", courseId: route.courseId })
          }
        />
      ) : null}
      {route.name === "quiz" ? (
        <QuizScreen
          quizId={route.quizId}
          onBack={() => setRoute({ name: "outline", courseId: route.courseId })}
        />
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  boot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f7f8fa",
  },
});
