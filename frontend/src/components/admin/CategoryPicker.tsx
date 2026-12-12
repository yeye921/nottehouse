"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/Checkbox";
import { ApiError, getAdminCategories, type AdminCategory } from "@/lib/api";

type State =
  | { status: "loading" }
  | { status: "ready"; categories: AdminCategory[] }
  | { status: "error"; message: string };

/** 상품의 카테고리 고르기 (P-11). 여러 개 고를 수 있고 비워 둬도 됩니다. */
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

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm text-ink">카테고리</legend>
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
      {state.status === "ready" &&
        (state.categories.length === 0 ? (
          <p className="text-xs text-sub">
            아직 카테고리가 없습니다.{" "}
            <Link href="/admin/categories" className="text-point underline underline-offset-2">
              카테고리 만들기
            </Link>
          </p>
        ) : (
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {state.categories.map((category) => (
              <Checkbox
                key={category.id}
                label={category.name}
                checked={value.includes(category.id)}
                disabled={disabled}
                onChange={(event) =>
                  onChange(
                    event.target.checked
                      ? [...value, category.id]
                      : value.filter((id) => id !== category.id),
                  )
                }
              />
            ))}
          </div>
        ))}
      <p className="text-xs text-sub">
        여러 개 고를 수 있습니다. 첫 화면에서는 고른 카테고리 층마다 나오고, 하나도 고르지 않으면 전체 상품 화면에만 나옵니다.
      </p>
    </fieldset>
  );
}
