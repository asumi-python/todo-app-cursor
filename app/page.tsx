import { supabase } from "@/lib/supabase";
import { Todo } from "@/lib/types";
import TodoList from "@/app/components/TodoList";

async function getTodos(): Promise<Todo[]> {
  const { data, error } = await supabase
    .from("todos")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to fetch todos:", error.message);
    return [];
  }
  return data ?? [];
}

export default async function Home() {
  const todos = await getTodos();

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 px-4 py-12">
      <div className="mx-auto max-w-lg">
        <h1 className="mb-8 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          ToDoリスト
        </h1>
        <TodoList initialTodos={todos} />
      </div>
    </main>
  );
}
