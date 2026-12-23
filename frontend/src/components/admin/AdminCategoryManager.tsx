"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  renameAdminCategory,
  reorderAdminCategories,
  type AdminCategory,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";
import { AdminPageHead, adminButton, adminInput, MoreMenu } from "./ui";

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
      <>
        <AdminPageHead title="카테고리" />
        <p role="status" className="py-16 text-center text-sm text-sub">
          불러오고 있습니다.
        </p>
      </>
    );
  }
  if (state.status === "error") {
    return (
      <>
        <AdminPageHead title="카테고리" />
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <p className="text-sm text-ink">카테고리를 불러오지 못했습니다.</p>
          <p className="text-xs text-sub">{state.message}</p>
          <button
            type="button"
            className={adminButton.secondary}
            onClick={() => {
              setState({ status: "loading" });
              setAttempt((value) => value + 1);
            }}
          >
            다시 시도
          </button>
        </div>
      </>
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
      showToast(`"${created.name}" 카테고리를 만들었습니다.`);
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
      showToast("이름을 바꿨습니다.");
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
      showToast(`"${category.name}" 카테고리를 지웠습니다.`);
    }, "지우지 못했습니다. 다시 시도해 주세요.");
  };

  const handleMove = (from: number, to: number) => {
    const previous = categories;
    const next = moveItem(categories, from, to);
    // 끌어 놓은 자리에 바로 보이게 하고, 서버가 거절하면 되돌립니다.
    setCategories(next);
    void run(async () => {
      try {
        const saved = await reorderAdminCategories(next.map((item) => item.id));
        setCategories(saved.categories);
      } catch (caught) {
        setCategories(previous);
        throw caught;
      }
    }, "순서를 바꾸지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요.");
  };

  return (
    <>
      <AdminPageHead title="카테고리" />

      <section className="overflow-hidden rounded-lg border border-line bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 text-xs text-sub sm:px-5">
          <span>끌어서 순서 변경 · 첫 화면 층과 상품 탭이 이 순서로 나옵니다</span>
          <span className="shrink-0">{categories.length}개</span>
        </div>

        {error && (
          <p role="alert" className="border-b border-line bg-point-soft px-4 py-2.5 text-sm text-point-strong sm:px-5">
            {error}
          </p>
        )}

        {categories.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-sub">아직 카테고리가 없습니다. 아래에서 만들어 주세요.</p>
        ) : (
          <ol>
            <SortableList ids={categories.map((item) => String(item.id))} layout="list" onMove={handleMove}>
              {categories.map((category, index) => (
                <SortableItem
                  key={category.id}
                  id={String(category.id)}
                  disabled={busy || editing !== null}
                  className="flex min-h-13 items-center gap-2 border-b border-line bg-white pl-2 pr-2 sm:pl-3 sm:pr-3"
                >
                  {(handle) =>
                    editing?.id === category.id ? (
                      <form noValidate onSubmit={handleRename} className="flex flex-1 items-center gap-1.5 py-2 pl-7">
                        <input
                          aria-label="카테고리 이름"
                          autoFocus
                          value={editing.name}
                          maxLength={MAX_NAME_LENGTH}
                          disabled={busy}
                          onChange={(event) => setEditing({ id: category.id, name: event.target.value })}
                          onKeyDown={(event) => event.key === "Escape" && setEditing(null)}
                          className={cn(adminInput, "flex-1 border-line")}
                        />
                        <button type="submit" disabled={busy} className={adminButton.primary}>
                          저장
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          disabled={busy}
                          className={adminButton.secondary}
                        >
                          취소
                        </button>
                      </form>
                    ) : (
                      <>
                        <DragHandle handle={handle} label={`${category.name} 순서 바꾸기`} disabled={busy} />
                        <span className="w-5 shrink-0 text-xs text-mute">{index + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-sm text-ink">{category.name}</span>
                        <Link
                          href={`/admin/products?category=${category.id}`}
                          className="shrink-0 text-xs text-sub hover:text-ink hover:underline"
                        >
                          상품 {category.productCount}개
                        </Link>
                        <MoreMenu
                          label={`${category.name} 더 보기`}
                          items={[
                            { label: "이름 바꾸기", onSelect: () => setEditing({ id: category.id, name: category.name }) },
                            { label: "삭제", danger: true, onSelect: () => handleDelete(category) },
                          ]}
                        />
                      </>
                    )
                  }
                </SortableItem>
              ))}
            </SortableList>
          </ol>
        )}

        <form noValidate onSubmit={handleCreate} className="flex gap-2 p-3 sm:px-5 sm:py-4">
          <input
            aria-label="새 카테고리 이름"
            value={newName}
            maxLength={MAX_NAME_LENGTH}
            disabled={busy}
            placeholder="새 카테고리 이름 (예: 무드등)"
            onChange={(event) => setNewName(event.target.value)}
            className={cn(adminInput, "flex-1 border-line sm:max-w-80")}
          />
          <button type="submit" disabled={busy || !newName.trim()} className={adminButton.primary}>
            추가
          </button>
        </form>
      </section>
    </>
  );
}
