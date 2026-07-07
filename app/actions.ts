"use server";

import { revalidatePath } from "next/cache";
import { supabase } from "@/lib/supabase";

export async function addTodo(text: string) {
  const { error } = await supabase
    .from("todos")
    .insert({ title: text.trim() });

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function toggleTodo(id: string, is_completed: boolean) {
  const { error } = await supabase
    .from("todos")
    .update({ is_completed })
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

export async function deleteTodo(id: string) {
  const { error } = await supabase
    .from("todos")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}
