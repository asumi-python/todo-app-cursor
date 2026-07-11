export type TimeOfDay = "朝" | "昼" | "夜";

export type Todo = {
  id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
  time_of_day: TimeOfDay | null;
  duration_minutes: number;
  completed_at: string | null;
};
