"use client";

import { useTransition, useState, useRef, useEffect } from "react";
import { Todo } from "@/lib/types";
import { addTodo, toggleTodo, deleteTodo, updateTodo } from "@/app/actions";

type DeleteConfirmState = { id: string; text: string } | null;
type Tab = "list" | "schedule" | "weekly";

function parseTimeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

function formatTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export default function TodoList({ initialTodos }: { initialTodos: Todo[] }) {
  const [todos, setTodos] = useState<Todo[]>(initialTodos);
  const [inputText, setInputText] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState<DeleteConfirmState>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [editingTime, setEditingTime] = useState("");
  const [editingDuration, setEditingDuration] = useState(30);
  const [activeTab, setActiveTab] = useState<Tab>("list");
  const confirmRef = useRef<HTMLDivElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  function handleAdd() {
    const text = inputText.trim();
    if (!text) return;

    const tod = timeOfDay || null;
    const dur = durationMinutes;

    const optimistic: Todo = {
      id: crypto.randomUUID(),
      title: text,
      is_completed: false,
      created_at: new Date().toISOString(),
      time_of_day: tod,
      duration_minutes: dur,
      completed_at: null,
    };
    setTodos((prev) => [...prev, optimistic]);
    setInputText("");

    startTransition(async () => {
      await addTodo(text, tod, dur);
    });
  }

  function handleToggle(todo: Todo) {
    const now = new Date().toISOString();
    const newCompleted = !todo.is_completed;
    setTodos((prev) =>
      prev.map((t) =>
        t.id === todo.id
          ? { ...t, is_completed: newCompleted, completed_at: newCompleted ? now : null }
          : t
      )
    );
    startTransition(async () => {
      await toggleTodo(todo.id, newCompleted);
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

  function startEdit(todo: Todo) {
    setEditingId(todo.id);
    setEditingText(todo.title);
    setEditingTime(todo.time_of_day ?? "");
    setEditingDuration(todo.duration_minutes);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingText("");
    setEditingTime("");
    setEditingDuration(30);
  }

  function saveEdit(id: string) {
    const text = editingText.trim();
    if (!text) { cancelEdit(); return; }
    const tod = editingTime || null;
    const dur = editingDuration;
    setTodos((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, title: text, time_of_day: tod, duration_minutes: dur } : t
      )
    );
    setEditingId(null);
    startTransition(async () => {
      await updateTodo(id, text, tod, dur);
    });
  }

  // 時間割: time_of_day が設定されているタスクを時刻順に並べる
  const scheduleTasks = todos
    .filter((t) => t.time_of_day)
    .sort((a, b) => parseTimeToMinutes(a.time_of_day!) - parseTimeToMinutes(b.time_of_day!));

  // 週間振り返り
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weeklyDone = todos.filter(
    (t) => t.is_completed && t.completed_at && new Date(t.completed_at) >= cutoff
  );
  const weeklyByDate: Record<string, Todo[]> = {};
  for (const todo of weeklyDone) {
    const label = new Date(todo.completed_at!).toLocaleDateString("ja-JP", {
      month: "numeric",
      day: "numeric",
      weekday: "short",
    });
    if (!weeklyByDate[label]) weeklyByDate[label] = [];
    weeklyByDate[label].push(todo);
  }
  const weeklyDates = Object.keys(weeklyByDate).sort((a, b) => {
    const ta = new Date(weeklyByDate[a][0].completed_at!).getTime();
    const tb = new Date(weeklyByDate[b][0].completed_at!).getTime();
    return tb - ta;
  });

  const tabs: { key: Tab; label: string }[] = [
    { key: "list", label: "タスク一覧" },
    { key: "schedule", label: "時間割" },
    { key: "weekly", label: "週間振り返り" },
  ];

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* 入力エリア */}
      <div className="mb-6 space-y-2">
        <div className="flex gap-2">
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
        {/* 開始時刻・所要時間 */}
        <div className="flex gap-2 items-center">
          <input
            type="time"
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
          <span className="text-xs text-gray-400 dark:text-gray-500">から</span>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={5}
              max={480}
              step={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-20 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition focus:border-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">分</span>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">（任意）</span>
        </div>
      </div>

      {/* タブ */}
      <div className="mb-4 flex gap-1 rounded-lg border border-gray-200 bg-gray-100 p-1 dark:border-gray-700 dark:bg-gray-800">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 rounded-md py-1.5 text-xs font-medium transition ${
              activeTab === tab.key
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 同期中インジケーター */}
      {isPending && (
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-400">
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500" />
          同期中...
        </div>
      )}

      {/* ── タスク一覧タブ ── */}
      {activeTab === "list" && (
        <>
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
                  className={`rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm transition dark:border-gray-700 dark:bg-gray-800 ${
                    editingId === todo.id ? "flex flex-col gap-2" : "flex items-center gap-3"
                  }`}
                >
                  {editingId === todo.id ? (
                    /* 編集モード */
                    <>
                      <div className="flex items-center gap-3">
                        {/* チェックボックス（編集中は無効） */}
                        <div className="h-5 w-5 flex-shrink-0 rounded-full border-2 border-gray-200 dark:border-gray-600" />
                        {/* タイトル編集 */}
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveEdit(todo.id);
                            if (e.key === "Escape") cancelEdit();
                          }}
                          className="flex-1 rounded border border-blue-400 px-2 py-0.5 text-sm outline-none ring-2 ring-blue-100 dark:border-blue-500 dark:bg-gray-700 dark:text-white dark:ring-blue-900/40"
                        />
                        {/* 保存/取消 */}
                        <div className="flex gap-1 flex-shrink-0">
                          <button
                            onClick={() => saveEdit(todo.id)}
                            className="rounded px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
                          >
                            保存
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="rounded px-2 py-1 text-xs text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
                          >
                            取消
                          </button>
                        </div>
                      </div>
                      {/* 時刻・所要時間の編集行 */}
                      <div className="flex items-center gap-2 pl-8">
                        <input
                          type="time"
                          value={editingTime}
                          onChange={(e) => setEditingTime(e.target.value)}
                          className="rounded border border-gray-300 px-2 py-1 text-xs outline-none focus:border-blue-400 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                        <span className="text-xs text-gray-400">から</span>
                        <input
                          type="number"
                          min={5}
                          max={480}
                          step={5}
                          value={editingDuration}
                          onChange={(e) => setEditingDuration(Number(e.target.value))}
                          className="w-16 rounded border border-gray-300 px-2 py-1 text-xs outline-none focus:border-blue-400 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                        <span className="text-xs text-gray-400">分</span>
                      </div>
                    </>
                  ) : (
                    /* 通常モード */
                    <>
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

                      {/* タイトル（クリックで編集） */}
                      <span
                        onClick={() => !todo.is_completed && startEdit(todo)}
                        title={todo.is_completed ? undefined : "クリックして編集"}
                        className={`flex-1 text-sm transition ${
                          todo.is_completed
                            ? "text-gray-400 line-through dark:text-gray-500"
                            : "cursor-pointer text-gray-800 hover:text-blue-600 dark:text-gray-200 dark:hover:text-blue-400"
                        }`}
                      >
                        {todo.title}
                      </span>

                      {/* 時刻バッジ */}
                      {todo.time_of_day && (
                        <span className="flex-shrink-0 text-xs text-gray-400 dark:text-gray-500">
                          {todo.time_of_day}
                        </span>
                      )}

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
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* ── 時間割タブ ── */}
      {activeTab === "schedule" && (
        <>
          {scheduleTasks.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-3xl mb-2">🗓️</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                時刻を設定したタスクがありません
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                タスク追加時に開始時刻を入力してください
              </p>
            </div>
          ) : (
            <ul className="space-y-1">
              {scheduleTasks.map((todo) => {
                const startMin = parseTimeToMinutes(todo.time_of_day!);
                const endMin = startMin + todo.duration_minutes;
                return (
                  <li
                    key={todo.id}
                    className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm dark:border-gray-700 dark:bg-gray-800"
                  >
                    <div className="flex-shrink-0 text-center">
                      <p className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                        {todo.time_of_day}
                      </p>
                      <p className="font-mono text-xs text-gray-400 dark:text-gray-500">
                        {formatTime(endMin)}
                      </p>
                    </div>
                    <div className="w-px self-stretch bg-gray-200 dark:bg-gray-600" />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm truncate ${
                        todo.is_completed
                          ? "line-through text-gray-400 dark:text-gray-500"
                          : "text-gray-800 dark:text-gray-200"
                      }`}>
                        {todo.title}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        {todo.duration_minutes}分
                      </p>
                    </div>
                    {todo.is_completed && (
                      <svg className="h-3.5 w-3.5 flex-shrink-0 text-blue-500" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                      </svg>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {/* ── 週間振り返りタブ ── */}
      {activeTab === "weekly" && (
        <div>
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-700 dark:bg-green-900/20">
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">
              {weeklyDone.length}
              <span className="ml-1 text-lg font-normal text-green-500">件</span>
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">直近7日間で完了したタスク</p>
          </div>

          {weeklyDone.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-3xl mb-2">🏆</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                直近7日間に完了したタスクはありません
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {weeklyDates.map((date) => (
                <div key={date}>
                  <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">{date}</p>
                  <ul className="space-y-1">
                    {weeklyByDate[date].map((todo) => (
                      <li
                        key={todo.id}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800"
                      >
                        <svg className="h-3.5 w-3.5 flex-shrink-0 text-green-500" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">{todo.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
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
