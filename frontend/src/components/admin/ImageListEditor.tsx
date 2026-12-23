"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { ApiError, uploadImage } from "@/lib/api";
import { cn } from "@/lib/cn";
import { adminImageUrl } from "@/lib/image";
import { shrinkImage } from "./shrinkImage";
import { moveItem, SortableItem, SortableList } from "./Sortable";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ImageListEditorProps = {
  /** 오류가 났을 때 이 칸으로 화면을 옮기는 데 씁니다. */
  id?: string;
  /** 화면 읽기 프로그램이 읽을 이름 */
  label: string;
  /** 주면 위에 이름과 함께 보여줍니다. 카드 제목이 없는 곳(팝업 설정)에서 씁니다. */
  hint?: string;
  paths: string[];
  max: number;
  /** 첫 번째 사진에 순번 대신 붙일 말 */
  firstBadge?: string;
  disabled?: boolean;
  error?: string;
  onChange: (paths: string[]) => void;
};

/** 올리고 있는 사진. 다 올라가면 paths 로 옮겨집니다. */
type Pending = { key: string; previewUrl: string };

let nextPendingKey = 0;

/** 한 장을 올리고 경로를 돌려줍니다. 실패하면 화면에 보여줄 문구를 담아 던집니다. */
async function uploadOne(file: File): Promise<string> {
  // 서버 한도(5MB)를 넘는 사진은 거절하지 않고 줄여서 올립니다.
  const ready = file.size > MAX_BYTES ? await shrinkImage(file, MAX_BYTES) : file;
  if (!ready) throw new Error("사진이 너무 커서 줄이지 못했습니다. 5MB 이하로 줄여서 올려 주세요.");
  try {
    return (await uploadImage(ready)).path;
  } catch (caught) {
    throw new Error(caught instanceof ApiError ? caught.message : "올리지 못했습니다.");
  }
}

const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer.types).includes("Files");

/** 사진 올리기와 순서 바꾸기 (A-03). 올린 사진은 저장 버튼을 눌러야 상품에 반영됩니다. */
export function ImageListEditor({
  id,
  label,
  hint,
  paths,
  max,
  firstBadge,
  disabled,
  error,
  onChange,
}: ImageListEditorProps) {
  const inputId = useId();
  const [pending, setPending] = useState<Pending[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [dropping, setDropping] = useState(false);

  // 여러 장을 차례로 올리는 동안에도 가장 최근 목록 뒤에 붙이려고 따로 들고 있습니다.
  const latestPaths = useRef(paths);
  useEffect(() => {
    latestPaths.current = paths;
  }, [paths]);

  const uploading = pending.length > 0;
  const full = paths.length + pending.length >= max;
  const blocked = disabled || uploading || full;

  const commit = (next: string[]) => {
    latestPaths.current = next;
    onChange(next);
  };

  const handleFiles = async (files: File[]) => {
    if (disabled || uploading) return;
    const room = Math.max(max - paths.length, 0);
    const rejected = files
      .slice(0, room)
      .filter((file) => !ACCEPTED_TYPES.includes(file.type))
      .map((file) => `${file.name}: JPG, PNG, WebP 사진만 올릴 수 있습니다.`);
    if (files.length > room) {
      rejected.unshift(`최대 ${max}장까지 올릴 수 있어 ${files.length - room}장은 올리지 않았습니다.`);
    }
    const accepted = files
      .slice(0, room)
      .filter((file) => ACCEPTED_TYPES.includes(file.type))
      .map((file) => {
        nextPendingKey += 1;
        return { file, key: `pending-${nextPendingKey}`, previewUrl: URL.createObjectURL(file) };
      });
    setErrors(rejected);
    setPending(accepted.map(({ key, previewUrl }) => ({ key, previewUrl })));

    // 고른 순서대로 붙도록 한 장씩 올립니다.
    for (const { file, key, previewUrl } of accepted) {
      const problem = await uploadOne(file).then(
        (path) => {
          commit([...latestPaths.current, path]);
          return null;
        },
        (caught: unknown) => `${file.name}: ${caught instanceof Error ? caught.message : "올리지 못했습니다."}`,
      );
      URL.revokeObjectURL(previewUrl);
      setPending((previous) => previous.filter((item) => item.key !== key));
      if (problem) setErrors((previous) => [...previous, problem]);
    }
  };

  // 같은 사진을 두 번 넣어도 줄을 구분할 수 있게 몇 번째로 나온 것인지 붙입니다.
  const seen = new Map<string, number>();
  const ids = paths.map((path) => {
    const count = seen.get(path) ?? 0;
    seen.set(path, count + 1);
    return `${path}#${count}`;
  });

  return (
    <div id={id} className="flex scroll-mt-24 flex-col gap-2.5">
      {hint && (
        <div className="flex flex-col gap-1">
          <p className="text-sm text-ink">{label}</p>
          <p className="text-xs text-sub">{hint}</p>
        </div>
      )}
      <div
        aria-label={`${label}. 사진을 끌어다 놓거나, 이곳을 누르고 붙여 넣을 수 있습니다.`}
        tabIndex={-1}
        onDragOver={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDropping(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropping(false);
        }}
        onDrop={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setDropping(false);
          void handleFiles(Array.from(event.dataTransfer.files));
        }}
        onPaste={(event) => {
          const files = Array.from(event.clipboardData.files);
          if (files.length === 0) return;
          event.preventDefault();
          void handleFiles(files);
        }}
        className={cn(
          "rounded-lg outline-offset-4 focus:outline-none",
          dropping && "outline-2 outline-dashed outline-point",
        )}
      >
        <ol className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-2.5">
          <SortableList ids={ids} layout="grid" onMove={(from, to) => commit(moveItem(paths, from, to))}>
            {paths.map((path, index) => (
              <SortableItem
                key={ids[index]}
                id={ids[index]}
                disabled={disabled}
                className={cn("relative", index === 0 && firstBadge && "col-span-2 row-span-2")}
              >
                {(handle) => (
                  <>
                    <div
                      {...handle}
                      aria-label={`${index + 1}번째 사진. 끌어서 순서를 바꿉니다.`}
                      className="relative aspect-square cursor-grab touch-none overflow-hidden rounded-lg bg-surface active:cursor-grabbing [&_img]:pointer-events-none"
                    >
                      <ProductImage src={adminImageUrl(path)} alt="" className="h-full w-full" />
                      {index === 0 && firstBadge && (
                        <span className="absolute bottom-1.5 left-1.5 rounded-sm bg-ink/80 px-1.5 text-xs text-white">
                          {firstBadge}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={disabled}
                      aria-label={`${index + 1}번째 사진 빼기`}
                      onClick={() => commit(paths.filter((_, i) => i !== index))}
                      className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-sm bg-white/90 text-ink shadow-sm hover:text-danger disabled:text-mute"
                    >
                      <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3.5">
                        <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </>
                )}
              </SortableItem>
            ))}
          </SortableList>
          {pending.map((item) => (
            <li key={item.key} className="relative aspect-square overflow-hidden rounded-lg bg-surface">
              {/* 아직 서버에 없는 사진이라 브라우저가 들고 있는 파일을 그대로 보여줍니다. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.previewUrl} alt="" className="h-full w-full object-cover opacity-40" />
              <span role="status" className="absolute inset-0 flex items-center justify-center text-xs text-ink">
                올리는 중
              </span>
            </li>
          ))}
          {!full && (
            <li className={cn(paths.length === 0 && pending.length === 0 && "col-span-3 sm:col-span-5")}>
              <input
                id={inputId}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple
                className="peer sr-only"
                disabled={blocked}
                onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.value = "";
                  if (files.length > 0) void handleFiles(files);
                }}
              />
              <label
                htmlFor={inputId}
                aria-disabled={blocked}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-center text-xs text-sub hover:border-ink hover:text-ink",
                  "peer-focus-visible:border-point aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
                  paths.length === 0 && pending.length === 0 ? "h-32" : "aspect-square",
                  error ? "border-danger" : "border-floorline",
                )}
              >
                <span aria-hidden className="text-xl font-light leading-none text-ink">
                  +
                </span>
                {paths.length === 0 && pending.length === 0 ? "사진 추가 · 끌어다 놓아도 됩니다" : "사진 추가"}
              </label>
            </li>
          )}
        </ol>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-0.5 text-xs text-danger">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      <p className="text-xs text-sub">
        {paths.length} / {max}장 · 끌어서 순서 변경 · 붙여넣기 가능 · 5MB가 넘으면 줄여서 올립니다
      </p>
    </div>
  );
}
