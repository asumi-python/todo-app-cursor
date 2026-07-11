"use server";

import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

export async function addTodo(
  text: string,
  time_of_day?: string | null,
  duration_minutes = 30
) {
  const { error } = await supabase.from("todos").insert({
    title: text.trim(),
    time_of_day: time_of_day ?? null,
    duration_minutes,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function toggleTodo(id: string, is_completed: boolean) {
  const { error } = await supabase
    .from("todos")
    .update({
      is_completed,
      completed_at: is_completed ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteTodo(id: string) {
  const { error } = await supabase.from("todos").delete().eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function updateTodo(
  id: string,
  title: string,
  time_of_day?: string | null,
  duration_minutes = 30
) {
  const { error } = await supabase
    .from("todos")
    .update({ title: title.trim(), time_of_day: time_of_day ?? null, duration_minutes })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}
