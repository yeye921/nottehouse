"use client";

import { MoreHorizontal, Pencil, Plus, Tags, Trash2, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/shadcn/alert-dialog";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Card } from "@/components/shadcn/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcn/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/shadcn/dropdown-menu";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Skeleton } from "@/components/shadcn/skeleton";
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
import { DragHandle, moveItem, SortableItem, SortableList } from "./Sortable";

type State = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

/** 이름을 적는 창. id 가 있으면 이름 바꾸기, 없으면 새로 만들기입니다. */
type NameDialog = { id: number | null; name: string; error: string | null };

const MAX_NAME_LENGTH = 20;

function messageOf(caught: unknown, fallback: string) {
  return caught instanceof ApiError ? caught.message : fallback;
}

/** 카테고리 관리 (A-15). 첫 화면의 층과 전체 상품 화면의 탭이 이 순서대로 나옵니다. */
export function AdminCategoryManager() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 창이 닫히는 동안에도 내용이 남아 있도록, 열림 여부와 내용을 따로 둡니다.
  const [nameDialog, setNameDialog] = useState<NameDialog>({ id: null, name: "", error: null });
  const [nameOpen, setNameOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const openCreate = () => {
    setNameDialog({ id: null, name: "", error: null });
    setNameOpen(true);
  };
  const openRename = (category: AdminCategory) => {
    setNameDialog({ id: category.id, name: category.name, error: null });
    setNameOpen(true);
  };
  const openDelete = (category: AdminCategory) => {
    setDeleteTarget(category);
    setDeleteError(null);
    setDeleteOpen(true);
  };

  const handleNameSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const name = nameDialog.name.trim();
    if (!name) {
      setNameDialog((current) => ({ ...current, error: "카테고리 이름을 입력해 주세요." }));
      return;
    }
    setBusy(true);
    try {
      if (nameDialog.id === null) {
        const created = await createAdminCategory(name);
        setCategories((list) => [...list, created]);
        showToast(`"${created.name}" 카테고리를 만들었습니다.`);
      } else {
        const saved = await renameAdminCategory(nameDialog.id, name);
        setCategories((list) => list.map((item) => (item.id === saved.id ? saved : item)));
        showToast("이름을 바꿨습니다.");
      }
      setNameOpen(false);
    } catch (caught) {
      const message = messageOf(caught, "저장하지 못했습니다. 다시 시도해 주세요.");
      setNameDialog((current) => ({ ...current, error: message }));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy || !deleteTarget) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await deleteAdminCategory(deleteTarget.id);
      setCategories((list) => list.filter((item) => item.id !== deleteTarget.id));
      showToast(`"${deleteTarget.name}" 카테고리를 지웠습니다.`);
      setDeleteOpen(false);
    } catch (caught) {
      setDeleteError(messageOf(caught, "지우지 못했습니다. 다시 시도해 주세요."));
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (from: number, to: number) => {
    if (busy) return;
    const previous = categories;
    const next = moveItem(categories, from, to);
    // 끌어 놓은 자리에 바로 보이게 하고, 서버가 거절하면 되돌립니다.
    setCategories(next);
    setBusy(true);
    setError(null);
    try {
      const saved = await reorderAdminCategories(next.map((item) => item.id));
      setCategories(saved.categories);
    } catch (caught) {
      setCategories(previous);
      setError(messageOf(caught, "순서를 바꾸지 못했습니다. 화면을 새로고침한 뒤 다시 시도해 주세요."));
    } finally {
      setBusy(false);
    }
  };

  const ready = state.status === "ready";

  return (
    <>
      <div className="mb-5">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-foreground sm:text-xl">카테고리</h1>
          {ready && categories.length > 0 && (
            <Button onClick={openCreate} className="shrink-0">
              <Plus />
              카테고리 추가
            </Button>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">첫 화면의 층과 상품 탭이 이 순서로 나옵니다.</p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-2 rounded-lg border border-line bg-point-soft px-4 py-3 text-sm text-point-strong"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      )}

      <Card className="gap-0 overflow-hidden py-0 shadow-xs">
        {state.status === "loading" && (
          <ul aria-busy aria-label="불러오고 있습니다">
            {[0, 1, 2].map((row) => (
              <li key={row} className="flex h-14 items-center gap-4 border-b border-line px-5 last:border-b-0">
                <Skeleton className="h-4 w-4" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="ml-auto h-5 w-14 rounded-full" />
              </li>
            ))}
          </ul>
        )}

        {state.status === "error" && (
          <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
            <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <TriangleAlert className="size-5" />
            </span>
            <p className="text-sm font-medium text-foreground">카테고리를 불러오지 못했습니다</p>
            <p className="text-sm text-muted-foreground">{state.message}</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setState({ status: "loading" });
                setAttempt((value) => value + 1);
              }}
            >
              다시 시도
            </Button>
          </div>
        )}

        {ready && categories.length === 0 && (
          <div className="flex flex-col items-center gap-1 px-6 py-14 text-center">
            <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Tags className="size-5" />
            </span>
            <p className="text-sm font-medium text-foreground">아직 카테고리가 없습니다</p>
            <p className="text-sm text-muted-foreground">상품을 등록하려면 카테고리가 하나 이상 있어야 합니다.</p>
            <Button className="mt-4" onClick={openCreate}>
              <Plus />
              카테고리 추가
            </Button>
          </div>
        )}

        {ready && categories.length > 0 && (
          <>
            <div
              className="flex h-10 items-center gap-2 border-b border-line bg-muted pl-3 pr-3 text-xs font-medium text-muted-foreground sm:pl-4"
            >
              <span className="w-6 shrink-0" />
              <span className="w-8 shrink-0">순서</span>
              <span className="flex-1">이름</span>
              <span className="w-16 shrink-0 text-right">상품</span>
              <span className="w-8 shrink-0" />
            </div>
            <ol>
              <SortableList ids={categories.map((item) => String(item.id))} layout="list" onMove={handleMove}>
                {categories.map((category, index) => (
                  <SortableItem
                    key={category.id}
                    id={String(category.id)}
                    disabled={busy}
                    className="flex h-14 items-center gap-2 border-b border-line bg-card pl-3 pr-3 last:border-b-0 hover:bg-muted sm:pl-4"
                  >
                    {(handle) => (
                      <>
                        <DragHandle handle={handle} label={`${category.name} 순서 바꾸기`} disabled={busy} />
                        <span className="w-8 shrink-0 text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                          {category.name}
                        </span>
                        <span className="flex w-16 shrink-0 justify-end">
                          {category.productCount > 0 ? (
                            <Badge variant="secondary" asChild>
                              <Link href={`/admin/products?category=${category.id}`}>{category.productCount}개</Link>
                            </Badge>
                          ) : (
                            <span className="px-2 text-xs text-mute">없음</span>
                          )}
                        </span>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`${category.name} 더 보기`}>
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onSelect={() => openRename(category)}>
                              <Pencil />
                              이름 바꾸기
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onSelect={() => openDelete(category)}>
                              <Trash2 />
                              삭제
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </>
                    )}
                  </SortableItem>
                ))}
              </SortableList>
            </ol>
          </>
        )}
      </Card>

      {ready && categories.length > 1 && (
        <p className="mt-3 text-xs text-muted-foreground">왼쪽 손잡이를 끌어 순서를 바꾸면 바로 저장됩니다.</p>
      )}

      <Dialog open={nameOpen} onOpenChange={(open) => !busy && setNameOpen(open)}>
        <DialogContent className="sm:max-w-sm">
          <form noValidate onSubmit={handleNameSubmit} className="grid gap-5">
            <DialogHeader>
              <DialogTitle>{nameDialog.id === null ? "카테고리 추가" : "이름 바꾸기"}</DialogTitle>
              <DialogDescription>
                {nameDialog.id === null ? "목록 맨 아래에 추가됩니다." : "첫 화면과 상품 탭의 이름도 함께 바뀝니다."}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="category-name">이름</Label>
              <Input
                id="category-name"
                value={nameDialog.name}
                maxLength={MAX_NAME_LENGTH}
                disabled={busy}
                placeholder="예: 무드등"
                aria-invalid={nameDialog.error !== null || undefined}
                autoComplete="off"
                onChange={(event) => setNameDialog((current) => ({ ...current, name: event.target.value, error: null }))}
              />
              {nameDialog.error && (
                <p role="alert" className="text-xs text-destructive">
                  {nameDialog.error}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setNameOpen(false)}>
                취소
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? "저장 중" : nameDialog.id === null ? "추가" : "저장"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={(open) => !busy && setDeleteOpen(open)}>
        <AlertDialogContent className="sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>&quot;{deleteTarget?.name}&quot; 카테고리를 지울까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && deleteTarget.productCount > 0
                ? `상품 ${deleteTarget.productCount}개는 지워지지 않고 이 카테고리에서만 빠집니다.`
                : "이 카테고리에 든 상품이 없습니다."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && (
            <p role="alert" className="text-sm text-destructive">
              {deleteError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>취소</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={busy}
              onClick={(event) => {
                // 서버 응답을 받은 뒤에 닫습니다.
                event.preventDefault();
                void handleDelete();
              }}
            >
              {busy ? "지우는 중" : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
