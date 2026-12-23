"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  createAdminProduct,
  updateAdminProduct,
  type AdminProductDetail,
  type AdminProductStatus,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { CategoryPicker } from "./CategoryPicker";
import { ImageListEditor } from "./ImageListEditor";
import {
  defaultInfoNoticeRows,
  InfoNoticeEditor,
  newInfoNoticeRow,
  type InfoNoticeRow,
} from "./InfoNoticeEditor";
import { newOptionRow, OptionListEditor, type OptionRow } from "./OptionListEditor";
import { statusLabel } from "./status";

type FormState = {
  name: string;
  price: string;
  /** 비어 있으면 할인하지 않습니다. (P-10) */
  listPrice: string;
  description: string;
  status: AdminProductStatus;
  madeToOrder: boolean;
  displayOrder: string;
  categoryIds: number[];
  mainImages: string[];
  detailImages: string[];
  options: OptionRow[];
  infoNotice: InfoNoticeRow[];
};

function emptyForm(): FormState {
  // 새 상품은 실수로 바로 공개되지 않게 숨김으로 시작합니다.
  return {
    name: "",
    price: "",
    listPrice: "",
    description: "",
    status: "HIDDEN",
    madeToOrder: false,
    displayOrder: "0",
    categoryIds: [],
    mainImages: [],
    detailImages: [],
    options: [newOptionRow()],
    infoNotice: defaultInfoNoticeRows(),
  };
}

function fromProduct(product: AdminProductDetail): FormState {
  return {
    name: product.name,
    price: String(product.price),
    listPrice: product.listPrice === null ? "" : String(product.listPrice),
    description: product.description,
    status: product.status,
    madeToOrder: product.madeToOrder,
    displayOrder: String(product.displayOrder),
    categoryIds: product.categoryIds,
    mainImages: product.mainImages,
    detailImages: product.detailImages,
    options: product.options.map((option) => ({
      key: `saved-${option.id}`,
      id: option.id,
      name: option.name,
      extraPrice: String(option.extraPrice),
      soldOut: option.soldOut,
    })),
    infoNotice: product.infoNotice.map((item) => newInfoNoticeRow(item.label, item.value)),
  };
}

/** 다른 상품을 복사해 새 상품을 채웁니다. 옵션은 새 옵션으로 만들고, 숨김으로 시작합니다. */
function fromCopy(product: AdminProductDetail): FormState {
  const form = fromProduct(product);
  return {
    ...form,
    name: `${product.name} 복사`.slice(0, MAX_NAME_LENGTH),
    status: "HIDDEN",
    options: form.options.map((option) => ({ ...option, key: newOptionRow().key, id: null })),
  };
}

const MAX_NAME_LENGTH = 100;

/** 오류를 보여줄 칸. 화면에 놓인 순서대로이며, 첫 오류 칸으로 화면을 옮길 때 이 순서를 씁니다. */
const fields = [
  "name",
  "price",
  "listPrice",
  "displayOrder",
  "categoryIds",
  "mainImages",
  "options",
  "infoNotice",
] as const;
type Field = (typeof fields)[number];
type Errors = Partial<Record<Field, string>>;

const fieldId = (field: Field) => `product-${field}`;

/** 화면에서 먼저 확인하는 것. 서버가 다시 확인하고, 서버의 문구가 최종입니다. */
function validate(form: FormState): Errors {
  const errors: Errors = {};
  if (!form.name.trim()) errors.name = "상품명을 입력해 주세요.";
  if (form.price === "") errors.price = "가격을 입력해 주세요.";
  if (form.listPrice !== "" && (discountRateOf(form) ?? 0) < 1) {
    errors.listPrice = "가격보다 1% 이상 높게 입력해 주세요. 할인하지 않으면 비워 두세요.";
  }
  if (form.displayOrder === "") errors.displayOrder = "노출 순서를 입력해 주세요.";
  if (form.categoryIds.length === 0) errors.categoryIds = "카테고리를 하나 이상 골라 주세요.";
  if (form.status !== "HIDDEN" && form.mainImages.length === 0) {
    errors.mainImages = "숨김이 아닌 상품은 대표 사진이 1장 이상 있어야 합니다.";
  }
  if (form.options.some((option) => !option.name.trim() || option.extraPrice === "")) {
    errors.options = "옵션명과 추가금을 모두 입력해 주세요. 추가금이 없으면 0입니다.";
  } else if (new Set(form.options.map((option) => option.name.trim())).size < form.options.length) {
    errors.options = "같은 이름의 옵션이 있습니다.";
  }
  if (form.infoNotice.some((row) => !row.label.trim() || !row.value.trim())) {
    errors.infoNotice = "항목명과 내용을 모두 입력해 주세요. 쓰지 않는 항목은 지워 주세요.";
  }
  return errors;
}

const digitsOnly = (value: string) => value.replace(/\D/g, "");
const withCommas = (digits: string) => (digits === "" ? "" : Number(digits).toLocaleString("ko-KR"));

/** 입력 중에 보여줄 할인율. 서버와 같은 방식(소수점 버림)이지만 저장되는 값은 서버가 계산합니다. */
function discountRateOf(form: FormState): number | null {
  const price = Number(form.price);
  const listPrice = Number(form.listPrice);
  if (form.price === "" || form.listPrice === "" || listPrice <= 0) return null;
  return Math.floor(((listPrice - price) * 100) / listPrice);
}

function listPriceHint(form: FormState): string {
  if (form.listPrice === "") return "비워 두면 할인하지 않습니다. 실제로 이 가격에 판 적이 있어야 합니다.";
  const rate = discountRateOf(form);
  if (rate === null || rate < 1) return "가격보다 1% 이상 높아야 합니다.";
  return `${rate}% 할인으로 보입니다`;
}

const statusHint: Record<AdminProductStatus, string> = {
  ON_SALE: "고객 화면에 보이고 주문할 수 있습니다.",
  SOLD_OUT: "고객 화면에 품절로 보이고 주문할 수 없습니다.",
  HIDDEN: "고객 화면에 보이지 않습니다.",
};

const LEAVE_QUESTION = "저장하지 않은 내용이 있습니다. 이 화면을 나갈까요?";

/** 저장하지 않은 내용이 있을 때 창을 닫거나 다른 화면으로 가기 전에 묻습니다. */
function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Next 의 화면 이동은 막는 기능이 없어서, 링크를 누르는 순간을 먼저 잡아 묻습니다.
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!window.confirm(LEAVE_QUESTION)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", handleUnload);
    document.addEventListener("click", handleClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("click", handleClick, true);
    };
  }, [active]);
}

type ProductFormProps = {
  /** 수정할 상품. 새 상품이면 null */
  product: AdminProductDetail | null;
  /** 새 상품을 이 상품의 내용으로 채워 시작합니다. */
  copyOf?: AdminProductDetail;
};

/** 상품 등록·수정 (A-02, A-03, A-04, P-09, P-10) */
export function ProductForm({ product, copyOf }: ProductFormProps) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminProductDetail | null>(product);
  const [form, setForm] = useState<FormState>(() =>
    product ? fromProduct(product) : copyOf ? fromCopy(copyOf) : emptyForm(),
  );
  // 저장된 내용과 달라졌는지 견주는 기준입니다.
  const [baseline, setBaseline] = useState(() => JSON.stringify(form));
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useLeaveWarning(!leaving && JSON.stringify(form) !== baseline);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    // 고친 칸의 오류는 바로 지웁니다.
    if (fields.includes(key as Field) && errors[key as Field]) {
      setErrors((previous) => ({ ...previous, [key]: undefined }));
    }
  };

  const save = async (status: AdminProductStatus) => {
    if (saving) return;
    const target = { ...form, status };
    const problems = validate(target);
    const firstProblem = fields.find((field) => problems[field]);
    setErrors(problems);
    setServerError(null);
    if (firstProblem) {
      const element = document.getElementById(fieldId(firstProblem));
      element?.scrollIntoView({ block: "center", behavior: "smooth" });
      element?.focus({ preventScroll: true });
      return;
    }
    setForm(target);
    setSaving(true);
    const body = {
      name: target.name.trim(),
      price: Number(target.price),
      listPrice: target.listPrice === "" ? null : Number(target.listPrice),
      description: target.description,
      status: target.status,
      madeToOrder: target.madeToOrder,
      displayOrder: Number(target.displayOrder),
      categoryIds: target.categoryIds,
      mainImages: target.mainImages,
      detailImages: target.detailImages,
      options: target.options.map((option) => ({
        id: option.id,
        name: option.name.trim(),
        extraPrice: Number(option.extraPrice),
        soldOut: option.soldOut,
      })),
      infoNotice: target.infoNotice.map((row) => ({ label: row.label.trim(), value: row.value.trim() })),
    };
    try {
      const result = saved ? await updateAdminProduct(saved.id, body) : await createAdminProduct(body);
      if (!saved) {
        setLeaving(true);
        router.replace(`/admin/products/${result.id}?saved=1`);
        return;
      }
      // 새로 만든 옵션에 서버가 붙인 ID를 받아 와야 다음 저장 때 같은 옵션이 또 생기지 않습니다.
      const next = fromProduct(result);
      setSaved(result);
      setForm(next);
      setBaseline(JSON.stringify(next));
      showToast("저장했습니다.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setServerError(
          "로그인이 풀렸습니다. 이 화면은 그대로 두고, 새 탭에서 관리자 로그인을 한 뒤 다시 저장해 주세요.",
        );
      } else {
        setServerError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save(form.status);
  };

  // 입력칸에서 Enter를 눌렀다고 긴 화면이 통째로 저장되지 않게 합니다. 저장은 버튼으로만 합니다.
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
  };

  const errorCount = fields.filter((field) => errors[field]).length;

  return (
    <form noValidate onSubmit={handleSubmit} onKeyDown={handleKeyDown} className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Link href="/admin/products" className="text-xs text-sub hover:text-point">
          ← 상품 목록
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-lg font-semibold text-ink">{saved ? saved.name : "새 상품 등록"}</h1>
          {saved && (
            <div className="flex gap-2">
              {saved.status !== "HIDDEN" && (
                <ButtonLink
                  href={`/products/${saved.id}`}
                  target="_blank"
                  variant="secondary"
                  className="flex-1 sm:flex-none"
                >
                  고객 화면에서 보기
                </ButtonLink>
              )}
              <ButtonLink
                href={`/admin/products/new?copy=${saved.id}`}
                variant="secondary"
                className="flex-1 sm:flex-none"
              >
                복사해서 새로 등록
              </ButtonLink>
            </div>
          )}
        </div>
        {!saved && copyOf && (
          <p className="text-xs text-sub">
            &quot;{copyOf.name}&quot;의 내용을 복사했습니다. 상품명·사진·옵션을 고친 뒤 등록해 주세요.
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2 rounded-lg bg-surface p-4">
        <legend className="sr-only">판매 상태</legend>
        <p aria-hidden className="text-sm text-ink">
          판매 상태
        </p>
        <div className="flex gap-2">
          {(Object.keys(statusLabel) as AdminProductStatus[]).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={form.status === status}
              disabled={saving}
              onClick={() => set("status", status)}
              className={cn(
                "h-11 flex-1 rounded-md border text-sm disabled:cursor-not-allowed sm:flex-none sm:px-6",
                form.status === status
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink hover:border-ink",
              )}
            >
              {statusLabel[status]}
            </button>
          ))}
        </div>
        <p className="text-xs text-sub">{statusHint[form.status]}</p>
      </fieldset>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-ink">기본 정보</h2>
        <Input
          id={fieldId("name")}
          label="상품명"
          value={form.name}
          maxLength={MAX_NAME_LENGTH}
          disabled={saving}
          error={errors.name}
          onChange={(event) => set("name", event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id={fieldId("price")}
            label="가격 (원)"
            inputMode="numeric"
            value={withCommas(form.price)}
            disabled={saving}
            error={errors.price}
            hint="손님이 내는 가격"
            onChange={(event) => set("price", digitsOnly(event.target.value).slice(0, 8))}
          />
          <Input
            id={fieldId("listPrice")}
            label="정가 (원, 할인할 때만)"
            inputMode="numeric"
            value={withCommas(form.listPrice)}
            disabled={saving}
            error={errors.listPrice}
            hint={listPriceHint(form)}
            onChange={(event) => set("listPrice", digitsOnly(event.target.value).slice(0, 8))}
          />
          <Input
            id={fieldId("displayOrder")}
            label="노출 순서"
            inputMode="numeric"
            value={form.displayOrder}
            disabled={saving}
            error={errors.displayOrder}
            hint="작을수록 앞에 보입니다."
            onChange={(event) => set("displayOrder", digitsOnly(event.target.value).slice(0, 4))}
          />
        </div>
        <CategoryPicker
          id={fieldId("categoryIds")}
          value={form.categoryIds}
          disabled={saving}
          error={errors.categoryIds}
          onChange={(ids) => set("categoryIds", ids)}
        />
        <Checkbox
          label="주문 후 제작 상품 (고객 화면에 &quot;주문 후 제작, 2~3일 내 발송&quot;을 표시합니다)"
          checked={form.madeToOrder}
          disabled={saving}
          onChange={(event) => set("madeToOrder", event.target.checked)}
        />
        <Textarea
          label="설명"
          value={form.description}
          maxLength={5000}
          disabled={saving}
          hint={`${form.description.length.toLocaleString("ko-KR")} / 5,000자`}
          onChange={(event) => set("description", event.target.value)}
        />
      </section>

      <section className="flex flex-col gap-6 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">사진</h2>
        <ImageListEditor
          id={fieldId("mainImages")}
          label="대표 사진"
          hint="첫 번째 사진이 상품 목록의 사진이 됩니다. 끌어서 순서를 바꿉니다. JPG·PNG·WebP, 5MB가 넘으면 줄여서 올립니다."
          paths={form.mainImages}
          max={10}
          firstBadge="목록 사진"
          disabled={saving}
          error={errors.mainImages}
          onChange={(paths) => set("mainImages", paths)}
        />
        <ImageListEditor
          label="상세 이미지"
          hint="설명 아래에 원래 비율대로 세로로 이어 붙여 보입니다."
          paths={form.detailImages}
          max={20}
          disabled={saving}
          onChange={(paths) => set("detailImages", paths)}
        />
      </section>

      <section className="border-t border-line pt-6">
        <OptionListEditor
          id={fieldId("options")}
          rows={form.options}
          disabled={saving}
          showErrors={Boolean(errors.options)}
          error={errors.options}
          onChange={(rows) => set("options", rows)}
        />
      </section>

      <section className="border-t border-line pt-6">
        <InfoNoticeEditor
          id={fieldId("infoNotice")}
          rows={form.infoNotice}
          disabled={saving}
          showErrors={Boolean(errors.infoNotice)}
          error={errors.infoNotice}
          onChange={(rows) => set("infoNotice", rows)}
        />
      </section>

      <div className="sticky bottom-0 z-20 flex flex-col gap-2 border-t border-line bg-white py-4">
        {errorCount > 0 && (
          <p role="alert" className="text-sm text-danger">
            입력을 확인해 주세요. 고칠 곳이 {errorCount}군데 있습니다.
          </p>
        )}
        {serverError && (
          <p role="alert" className="text-sm text-danger">
            {serverError}
          </p>
        )}
        {form.status === "HIDDEN" ? (
          <div className="flex gap-2">
            <Button type="submit" variant="secondary" size="lg" disabled={saving} className="flex-1">
              {saving ? "저장하고 있습니다" : "숨김으로 저장"}
            </Button>
            <Button size="lg" disabled={saving} className="flex-1" onClick={() => void save("ON_SALE")}>
              저장하고 판매 시작
            </Button>
          </div>
        ) : (
          <Button type="submit" size="lg" fullWidth disabled={saving}>
            {saving ? "저장하고 있습니다" : saved ? "저장" : "등록"}
          </Button>
        )}
      </div>
    </form>
  );
}
