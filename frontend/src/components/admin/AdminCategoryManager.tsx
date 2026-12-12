"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { StateMessage } from "@/components/ui/StateMessage";
import {
  ApiError,
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  renameAdminCategory,
  reorderAdminCategories,
  type AdminCategory,
} from "@/lib/api";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

const MAX_NAME_LENGTH = 20;

function messageOf(caught: unknown, fallback: string) {
  return caught instanceof ApiError ? caught.message : fallback;
}

/** 카테고리 관리 (A-15). 첫 화면의 층과 전체 상품 화면의 탭이 이 순서대로 나옵니다. */
export function AdminCategoryManager() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAdminCategories()
      .then((response) => {
        if (cancelled) return;
        setCategories(response.categories);
        setState({ status: "ready" });
      })
      .catch((caught: unknown) => {
        if (!cancelled) setState({ status: "error", message: messageOf(caught, "잠시 후 다시 시도해 주세요.") });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (state.status === "loading") {
    return (
      <p role="status" className="py-16 text-center text-sm text-sub">
        카테고리를 불러오고 있습니다.
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <StateMessage
        title="카테고리를 불러오지 못했습니다."
        description={state.message}
        action={
          <Button
            variant="secondary"
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </Button>
        }
      />
    );
  }

  /** 서버 작업 하나를 돌리고, 실패하면 문구를 보여 줍니다. */
  const run = async (work: () => Promise<void>, fallback: string) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (caught) {
      setError(messageOf(caught, fallback));
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) {
      setError("카테고리 이름을 입력해 주세요.");
      return;
    }
    void run(async () => {
      const created = await createAdminCategory(name);
      setCategories((list) => [...list, created]);
      setNewName("");
    }, "추가하지 못했습니다. 다시 시도해 주세요.");
  };

  const handleRename = (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) {
      setError("카테고리 이름을 입력해 주세요.");
      return;
    }
    void run(async () => {
      const saved = await renameAdminCategory(editing.id, name);
      setCategories((list) => list.map((item) => (item.id === saved.id ? saved : item)));
      setEditing(null);
    }, "이름을 바꾸지 못했습니다. 다시 시도해 주세요.");
  };

  const handleDelete = (category: AdminCategory) => {
    const question =
      category.productCount > 0
        ? `"${category.name}" 카테고리를 지울까요?\n상품 ${category.productCount}개는 지워지지 않고 이 카테고리에서만 빠집니다.`
        : `"${category.name}" 카테고리를 지울까요?`;
    if (!window.confirm(question)) return;
    void run(async () => {
      await deleteAdminCategory(category.id);
      setCategories((list) => list.filter((item) => item.id !== category.id));
    }, "지우지 못했습니다. 다시 시도해 주세요.");
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const next = [...categories];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    void run(async () => {
      const saved = await reorderAdminCategories(next.map((item) => item.id));
      setCategories(saved.categories);
    }, "순서를 바꾸지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold text-ink">카테고리</h1>
        <p className="text-sm text-sub">
          첫 화면의 층과 전체 상품 화면의 탭이 이 순서대로 나옵니다. 상품에는 상품 수정 화면에서 카테고리를 고릅니다.
        </p>
      </div>

      <form noValidate onSubmit={handleCreate} className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            label="새 카테고리"
            value={newName}
            maxLength={MAX_NAME_LENGTH}
            disabled={busy}
            placeholder="예: 무드등"
            onChange={(event) => setNewName(event.target.value)}
          />
        </div>
        <Button type="submit" disabled={busy}>
          추가
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <p className="rounded-lg border border-line px-4 py-10 text-center text-sm text-sub">
          아직 카테고리가 없습니다.
        </p>
      ) : (
        <ol className="flex flex-col divide-y divide-line border-y border-line">
          {categories.map((category, index) => (
            <li key={category.id} className="flex items-center gap-3 py-3">
              <div className="flex flex-col">
                <MoveButton
                  label={`${category.name} 위로`}
                  direction="up"
                  disabled={busy || index === 0}
                  onClick={() => handleMove(index, -1)}
                />
                <MoveButton
                  label={`${category.name} 아래로`}
                  direction="down"
                  disabled={busy || index === categories.length - 1}
                  onClick={() => handleMove(index, 1)}
                />
              </div>
              {editing?.id === category.id ? (
                <form noValidate onSubmit={handleRename} className="flex flex-1 items-center gap-2">
                  <input
                    aria-label="카테고리 이름"
                    autoFocus
                    value={editing.name}
                    maxLength={MAX_NAME_LENGTH}
                    disabled={busy}
                    onChange={(event) => setEditing({ id: category.id, name: event.target.value })}
                    className="h-9 min-w-0 flex-1 rounded-sm border border-line px-3 text-sm text-ink focus:border-ink focus:outline-none"
                  />
                  <TextButton type="submit" disabled={busy}>
                    저장
                  </TextButton>
                  <TextButton onClick={() => setEditing(null)} disabled={busy}>
                    취소
                  </TextButton>
                </form>
              ) : (
                <>
                  <p className="flex flex-1 items-baseline gap-2 text-sm text-ink">
                    {category.name}
                    <span className="text-xs text-sub">상품 {category.productCount}개</span>
                  </p>
                  <TextButton onClick={() => setEditing({ id: category.id, name: category.name })} disabled={busy}>
                    이름 바꾸기
                  </TextButton>
                  <TextButton onClick={() => handleDelete(category)} disabled={busy}>
                    삭제
                  </TextButton>
                </>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function MoveButton({
  label,
  direction,
  disabled,
  onClick,
}: {
  label: string;
  direction: "up" | "down";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-6 items-center justify-center text-sub hover:text-ink disabled:text-line"
    >
      <Icon name="chevron-down" className={direction === "up" ? "size-3.5 rotate-180" : "size-3.5"} />
    </button>
  );
}

function TextButton({
  type = "button",
  disabled,
  onClick,
  children,
}: {
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="shrink-0 text-xs text-sub underline-offset-4 hover:text-ink hover:underline disabled:text-mute"
    >
      {children}
    </button>
  );
}
