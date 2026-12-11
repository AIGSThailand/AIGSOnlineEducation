export type MobileOutlineStep = {
  key: string;
  kind: "lesson" | "quiz";
  contentId: string;
  title: string;
  href: string;
  nested: boolean;
  completed: boolean;
  locked: boolean;
};

export type MobileCourseOutline = {
  title: string;
  completedCount: number;
  stepCount: number;
  sections: { id: string; title: string; data: MobileOutlineStep[] }[];
};
