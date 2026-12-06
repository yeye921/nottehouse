"use client";

import { useId, useRef, useState } from "react";
import { ProductImage } from "@/components/product/ProductImage";
import { ApiError, uploadImage } from "@/lib/api";
import { adminImageUrl } from "@/lib/image";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type ImageListEditorProps = {
  label: string;
  hint: string;
  paths: string[];
  max: number;
  disabled?: boolean;
  onChange: (paths: string[]) => void;
};

const smallButton =
  "rounded-sm border border-line bg-white px-2 py-1 text-xs text-ink hover:border-ink " +
  "disabled:cursor-not-allowed disabled:text-mute disabled:hover:border-line";

/** 사진 올리기와 순서 바꾸기 (A-03). 올린 사진은 저장 버튼을 눌러야 상품에 반영됩니다. */
export function ImageListEditor({ label, hint, paths, max, disabled, onChange }: ImageListEditorProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const move = (index: number, offset: number) => {
    const next = [...paths];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    onChange(next);
  };

  const handleFiles = async (files: File[]) => {
    const problems: string[] = [];
    const room = max - paths.length;
    if (files.length > room) {
      problems.push(`최대 ${max}장까지 올릴 수 있어 ${files.length - Math.max(room, 0)}장은 올리지 않았습니다.`);
    }
    const added: string[] = [];
    setUploading(true);
    // 서버도 다시 확인하지만, 크기와 형식은 올리기 전에 먼저 알려줍니다.
    for (const file of files.slice(0, Math.max(room, 0))) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        problems.push(`${file.name}: JPG, PNG, WebP 사진만 올릴 수 있습니다.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        problems.push(`${file.name}: 사진은 한 장에 5MB까지 올릴 수 있습니다.`);
        continue;
      }
      try {
        const { path } = await uploadImage(file);
        added.push(path);
      } catch (error) {
        problems.push(`${file.name}: ${error instanceof ApiError ? error.message : "올리지 못했습니다."}`);
      }
    }
    setUploading(false);
    setErrors(problems);
    if (added.length > 0) onChange([...paths, ...added]);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm text-ink">{label}</legend>
      <p className="text-xs text-sub">{hint}</p>

      {paths.length > 0 && (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {paths.map((path, index) => (
            <li key={`${path}-${index}`} className="flex flex-col gap-1.5">
              <div className="relative aspect-square overflow-hidden rounded-md bg-surface">
                <ProductImage src={adminImageUrl(path)} alt={`${label} ${index + 1}`} className="h-full w-full" />
                <span className="absolute left-1.5 top-1.5 rounded-sm bg-ink px-1.5 text-xs text-white">
                  {index + 1}
                </span>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled || index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={`${index + 1}번째 사진을 앞으로`}
                >
                  ←
                </button>
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled || index === paths.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={`${index + 1}번째 사진을 뒤로`}
                >
                  →
                </button>
                <button
                  type="button"
                  className={smallButton}
                  disabled={disabled}
                  onClick={() => onChange(paths.filter((_, i) => i !== index))}
                >
                  빼기
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPTED_TYPES.join(",")}
          multiple
          className="sr-only"
          disabled={disabled || uploading || paths.length >= max}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length > 0) void handleFiles(files);
          }}
        />
        <label
          htmlFor={inputId}
          aria-disabled={disabled || uploading || paths.length >= max}
          className="inline-flex h-11 cursor-pointer items-center rounded-md border border-line bg-white px-4 text-sm text-ink hover:border-ink aria-disabled:cursor-not-allowed aria-disabled:text-mute aria-disabled:hover:border-line"
        >
          {uploading ? "올리고 있습니다" : "사진 올리기"}
        </label>
        <span className="ml-3 text-xs text-sub">
          {paths.length} / {max}장
        </span>
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-0.5 text-xs text-danger">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}
