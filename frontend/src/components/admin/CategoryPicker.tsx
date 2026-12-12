"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/Select";
import { ApiError, getAdminCategories, type AdminCategory } from "@/lib/api";

type State =
  | { status: "loading" }
  | { status: "ready"; categories: AdminCategory[] }
  | { status: "error"; message: string };

/** 상품의 카테고리 고르기 (P-11). 드롭다운에서 하나씩 더하고, 여러 개 고를 수 있으며 비워 둬도 됩니다. */
export function CategoryPicker({
  value,
  disabled,
  onChange,
}: {
  value: number[];
  disabled?: boolean;
  onChange: (ids: number[]) => void;
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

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
  const selected = categories.filter((category) => value.includes(category.id));
  const remaining = categories.filter((category) => !value.includes(category.id));

  return (
    <div className="flex flex-col gap-2">
      {state.status === "ready" && categories.length > 0 ? (
        <Select
          label="카테고리"
          value=""
          disabled={disabled || remaining.length === 0}
          onChange={(event) => {
            const id = Number(event.target.value);
            if (id) onChange([...value, id]);
          }}
        >
          <option value="">{remaining.length === 0 ? "모든 카테고리를 골랐습니다" : "카테고리 추가"}</option>
          {remaining.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      ) : (
        <p className="text-sm text-ink">카테고리</p>
      )}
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
      {state.status === "ready" && categories.length === 0 && (
        <p className="text-xs text-sub">
          아직 카테고리가 없습니다.{" "}
          <Link href="/admin/categories" className="text-point underline underline-offset-2">
            카테고리 만들기
          </Link>
        </p>
      )}
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {selected.map((category) => (
            <li
              key={category.id}
              className="flex items-center gap-1 rounded-sm border border-line bg-surface py-1 pl-2.5 pr-1 text-sm text-ink"
            >
              {category.name}
              <button
                type="button"
                aria-label={`${category.name} 빼기`}
                disabled={disabled}
                onClick={() => onChange(value.filter((id) => id !== category.id))}
                className="flex size-6 items-center justify-center text-sub hover:text-ink"
              >
                <Icon name="close" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-sub">
        여러 개 고를 수 있습니다. 첫 화면에서는 고른 카테고리 층마다 나오고, 하나도 고르지 않으면 전체 상품 화면에만 나옵니다.
      </p>
    </div>
  );
}
