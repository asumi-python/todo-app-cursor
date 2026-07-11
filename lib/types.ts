export type Todo = {
  id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
  time_of_day: string | null;
  duration_minutes: number;
  completed_at: string | null;
};
