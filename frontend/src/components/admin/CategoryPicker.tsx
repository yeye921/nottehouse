"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { ApiError, createAdminCategory, getAdminCategories, type AdminCategory } from "@/lib/api";
import { cn } from "@/lib/cn";
import { adminButton, adminInput } from "./ui";

type State =
  | { status: "loading" }
  | { status: "ready"; categories: AdminCategory[] }
  | { status: "error"; message: string };

const MAX_NAME_LENGTH = 20;

/** 상품의 카테고리 고르기 (P-11). 눌러서 고르고, 하나 이상 골라야 하며, 여기서 바로 새로 만들 수 있습니다. */
export function CategoryPicker({
  id,
  value,
  disabled,
  error,
  onChange,
}: {
  id?: string;
  value: number[];
  disabled?: boolean;
  error?: string;
  onChange: (ids: number[]) => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminCategories()
      .then((response) => {
        if (!cancelled) setState({ status: "ready", categories: response.categories });
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: caught instanceof ApiError ? caught.message : "카테고리를 불러오지 못했습니다.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const categories = state.status === "ready" ? state.categories : [];

  const toggle = (categoryId: number) =>
    onChange(value.includes(categoryId) ? value.filter((item) => item !== categoryId) : [...value, categoryId]);

  const create = async () => {
    const name = newName.trim();
    if (!name || creating || state.status !== "ready") return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createAdminCategory(name);
      setState({ status: "ready", categories: [...state.categories, created] });
      onChange([...value, created.id]);
      setNewName("");
      setAdding(false);
    } catch (caught) {
      setCreateError(caught instanceof ApiError ? caught.message : "카테고리를 만들지 못했습니다.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div id={id} className="flex scroll-mt-24 flex-col gap-2">
      {state.status === "loading" && <p className="text-xs text-sub">불러오고 있습니다.</p>}
      {state.status === "error" && (
        <p className="text-xs text-danger">
          {state.message}{" "}
          <button
            type="button"
            className="text-point underline underline-offset-2"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((count) => count + 1);
            }}
          >
            다시 시도
          </button>
        </p>
      )}

      {state.status === "ready" && (
        <ul role="group" aria-label="카테고리" className="flex flex-wrap gap-1.5">
          {categories.map((category) => {
            const selected = value.includes(category.id);
            return (
              <li key={category.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => toggle(category.id)}
                  className={cn(
                    "flex h-8 items-center gap-1 rounded-md border px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50",
                    selected
                      ? "border-ink bg-ink text-white"
                      : cn("bg-white text-ink hover:border-ink", error ? "border-danger" : "border-line"),
                  )}
                >
                  {selected && <Icon name="check" className="size-3.5" />}
                  {category.name}
                </button>
              </li>
            );
          })}
          {!adding && (
            <li>
              <button
                type="button"
                disabled={disabled}
                onClick={() => setAdding(true)}
                className="flex h-8 items-center rounded-md border border-dashed border-floorline px-3 text-sm text-sub hover:border-ink hover:text-ink disabled:opacity-50"
              >
                + 새로 만들기
              </button>
            </li>
          )}
        </ul>
      )}

      {state.status === "ready" && adding && (
        <div className="flex gap-1.5">
          <input
            autoFocus
            aria-label="새 카테고리 이름"
            placeholder="새 카테고리 이름"
            value={newName}
            maxLength={MAX_NAME_LENGTH}
            disabled={disabled || creating}
            onChange={(event) => {
              setNewName(event.target.value);
              setCreateError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setAdding(false);
                setNewName("");
                return;
              }
              // 상품 저장으로 넘어가지 않고 카테고리만 만듭니다.
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              void create();
            }}
            className={cn(adminInput, "h-8 flex-1 border-line")}
          />
          <button
            type="button"
            disabled={disabled || creating || !newName.trim()}
            onClick={() => void create()}
            className={cn(adminButton.primary, "h-8 px-3")}
          >
            {creating ? "만드는 중" : "만들기"}
          </button>
          <button
            type="button"
            onClick={() => {
              setAdding(false);
              setNewName("");
              setCreateError(null);
            }}
            className={cn(adminButton.secondary, "h-8 px-3")}
          >
            취소
          </button>
        </div>
      )}

      {createError && (
        <p role="alert" className="text-xs text-danger">
          {createError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
