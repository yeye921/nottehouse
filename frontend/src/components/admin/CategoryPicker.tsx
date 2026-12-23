"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { ApiError, createAdminCategory, getAdminCategories, type AdminCategory } from "@/lib/api";
import { cn } from "@/lib/cn";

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
    } catch (caught) {
      setCreateError(caught instanceof ApiError ? caught.message : "카테고리를 만들지 못했습니다.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <fieldset id={id} className="flex scroll-mt-20 flex-col gap-2">
      <legend className="mb-1.5 text-sm text-ink">카테고리</legend>

      {state.status === "loading" && <p className="text-xs text-sub">카테고리를 불러오고 있습니다.</p>}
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
        <>
          {categories.length > 0 && (
            <ul className="flex flex-wrap gap-2">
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
                        "flex h-11 items-center gap-1.5 rounded-md border px-3.5 text-sm disabled:cursor-not-allowed disabled:text-mute",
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
            </ul>
          )}
          <div className="flex gap-2">
            <input
              aria-label="새 카테고리 이름"
              placeholder={categories.length === 0 ? "첫 카테고리 이름 (예: 키링)" : "새 카테고리 이름"}
              value={newName}
              maxLength={MAX_NAME_LENGTH}
              disabled={disabled || creating}
              onChange={(event) => {
                setNewName(event.target.value);
                setCreateError(null);
              }}
              onKeyDown={(event) => {
                // 상품 저장으로 넘어가지 않고 카테고리만 만듭니다.
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                void create();
              }}
              className="h-11 w-0 max-w-60 flex-1 rounded-md border border-line bg-white px-3 text-base text-ink placeholder:text-mute focus:border-point focus:outline-none disabled:bg-surface disabled:text-mute"
            />
            <button
              type="button"
              disabled={disabled || creating || !newName.trim()}
              onClick={() => void create()}
              className="h-11 shrink-0 rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink disabled:cursor-not-allowed disabled:text-mute disabled:hover:border-line"
            >
              {creating ? "만들고 있습니다" : "만들기"}
            </button>
          </div>
        </>
      )}

      {createError && (
        <p role="alert" className="text-xs text-danger">
          {createError}
        </p>
      )}
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : (
        <p className="text-xs text-sub">
          하나 이상 고릅니다. 여러 개 고르면 첫 화면에서 그 카테고리 층마다 나옵니다.
        </p>
      )}
    </fieldset>
  );
}
