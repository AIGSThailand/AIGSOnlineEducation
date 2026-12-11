export type MobileLesson = {
  title: string;
  href: string;
  paragraphs: string[];
  video: { url: string; hls: boolean } | null;
  hasVideo: boolean;
  completed: boolean;
  canComplete: boolean;
};
