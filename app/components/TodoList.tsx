"use client";

import { useTransition, useState, useRef, useEffect } from "react";
import { Todo } from "@/lib/types";
import { addTodo, toggleTodo, deleteTodo } from "@/app/actions";

type DeleteConfirmState = { id: string; text: string } | null;

export default function TodoList({ initialTodos }: { initialTodos: Todo[] }) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [inputText, setInputText] = useState("");
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<DeleteConfirmState>(null);
  const confirmRef = useRef<HTMLDivElement>(null);

  // 確認ダイアログ外クリックで閉じる
  useEffect(() => {
    if (!confirmDelete) return;
    const handler = (e: MouseEvent) => {
      if (confirmRef.current && !confirmRef.current.contains(e.target as Node)) {
        setConfirmDelete(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [confirmDelete]);

  function handleAdd() {
    const text = inputText.trim();
    if (!text) return;

    const optimistic: Todo = {
      id: crypto.randomUUID(),
      title: text,
      is_completed: false,
      created_at: new Date().toISOString(),
    };
    setTodos((prev) => [...prev, optimistic]);
    setInputText("");

    startTransition(async () => {
      await addTodo(text);
    });
  }

  function handleToggle(todo: Todo) {
    setTodos((prev) =>
      prev.map((t) =>
        t.id === todo.id ? { ...t, is_completed: !t.is_completed } : t
      )
    );
    startTransition(async () => {
      await toggleTodo(todo.id, !todo.is_completed);
    });
  }

  function handleDeleteConfirm(todo: Todo) {
    setConfirmDelete({ id: todo.id, text: todo.title });
  }

  function handleDeleteExecute() {
    if (!confirmDelete) return;
    const id = confirmDelete.id;
    setConfirmDelete(null);
    setTodos((prev) => prev.filter((t) => t.id !== id));
    startTransition(async () => {
      await deleteTodo(id);
    });
  }

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* 入力エリア */}
      <div className="flex gap-2 mb-6">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="新しいタスクを入力..."
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-400"
        />
        <button
          onClick={handleAdd}
          disabled={!inputText.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-600"
        >
          追加
        </button>
      </div>

      {/* 読み込み中 */}
      {isPending && (
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-400">
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500" />
          同期中...
        </div>
      )}

      {/* タスクリスト */}
      {todos.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-gray-500 dark:text-gray-400 font-medium">タスクはまだありません</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            上のフォームからタスクを追加しましょう
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {todos.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm transition dark:border-gray-700 dark:bg-gray-800"
            >
              {/* チェックボックス */}
              <button
                onClick={() => handleToggle(todo)}
                aria-label={todo.is_completed ? "未完了に戻す" : "完了にする"}
                className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 transition
                  ${todo.is_completed
                    ? "border-blue-500 bg-blue-500 text-white"
                    : "border-gray-300 hover:border-blue-400 dark:border-gray-600"
                  }`}
              >
                {todo.is_completed && (
                  <svg className="h-3 w-3" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                  </svg>
                )}
              </button>

              {/* テキスト */}
              <span
                className={`flex-1 text-sm transition ${
                  todo.is_completed
                    ? "text-gray-400 line-through dark:text-gray-500"
                    : "text-gray-800 dark:text-gray-200"
                }`}
              >
                {todo.title}
              </span>

              {/* 削除ボタン */}
              <button
                onClick={() => handleDeleteConfirm(todo)}
                aria-label="削除"
                className="flex-shrink-0 rounded p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* 削除確認ダイアログ */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div
            ref={confirmRef}
            className="mx-4 w-full max-w-sm rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800"
          >
            <p className="text-base font-semibold text-gray-800 dark:text-gray-100">
              タスクを削除しますか？
            </p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
              「{confirmDelete.text}」
            </p>

            <div className="mt-5 flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                キャンセル
              </button>
              <button
                onClick={handleDeleteExecute}
                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600"
              >
                削除する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
