"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import { showToast } from "@/components/ui/Toast";
import {
  ApiError,
  createAdminProduct,
  deleteAdminProduct,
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
import {
  AdminCard,
  AdminField,
  AdminLinkButton,
  AdminPageHead,
  adminInput,
  MoreMenu,
  SaveBar,
  Segmented,
  Switch,
} from "./ui";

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

const statusHint: Record<AdminProductStatus, string> = {
  ON_SALE: "고객 화면에 보이고 주문할 수 있습니다.",
  SOLD_OUT: "고객 화면에 품절로 보이고, 주문은 받지 않습니다.",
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

const statusOptions = (Object.keys(statusLabel) as AdminProductStatus[]).map((value) => ({
  value,
  label: statusLabel[value],
}));

/** 상품 등록·수정 (A-02, A-03, A-04, A-13, P-09, P-10) */
export function ProductForm({ product, copyOf }: ProductFormProps) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminProductDetail | null>(product);
  const [initial] = useState<FormState>(() =>
    product ? fromProduct(product) : copyOf ? fromCopy(copyOf) : emptyForm(),
  );
  const [form, setForm] = useState<FormState>(initial);
  // 마지막으로 저장된 내용. 이것과 달라지면 저장 막대를 띄우고, 취소하면 여기로 돌아갑니다.
  const [baseline, setBaseline] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [photoTab, setPhotoTab] = useState<"main" | "detail">("main");

  const dirty = JSON.stringify(form) !== JSON.stringify(baseline);
  useLeaveWarning(!leaving && dirty);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    // 고친 칸의 오류는 바로 지웁니다.
    if (fields.includes(key as Field) && errors[key as Field]) {
      setErrors((previous) => ({ ...previous, [key]: undefined }));
    }
  };

  const save = async () => {
    if (saving) return;
    const problems = validate(form);
    const firstProblem = fields.find((field) => problems[field]);
    setErrors(problems);
    setServerError(null);
    if (firstProblem) {
      if (firstProblem === "mainImages") setPhotoTab("main");
      const element = document.getElementById(fieldId(firstProblem));
      element?.scrollIntoView({ block: "center", behavior: "smooth" });
      element?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
      return;
    }
    setSaving(true);
    const body = {
      name: form.name.trim(),
      price: Number(form.price),
      listPrice: form.listPrice === "" ? null : Number(form.listPrice),
      description: form.description,
      status: form.status,
      madeToOrder: form.madeToOrder,
      displayOrder: Number(form.displayOrder),
      categoryIds: form.categoryIds,
      mainImages: form.mainImages,
      detailImages: form.detailImages,
      options: form.options.map((option) => ({
        id: option.id,
        name: option.name.trim(),
        extraPrice: Number(option.extraPrice),
        soldOut: option.soldOut,
      })),
      infoNotice: form.infoNotice.map((row) => ({ label: row.label.trim(), value: row.value.trim() })),
    };
    try {
      const result = saved ? await updateAdminProduct(saved.id, body) : await createAdminProduct(body);
      if (!saved) {
        setLeaving(true);
        showToast("등록했습니다.");
        router.replace(`/admin/products/${result.id}`);
        return;
      }
      // 새로 만든 옵션에 서버가 붙인 ID를 받아 와야 다음 저장 때 같은 옵션이 또 생기지 않습니다.
      const next = fromProduct(result);
      setSaved(result);
      setForm(next);
      setBaseline(next);
      showToast("저장했습니다.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setServerError("로그인이 풀렸습니다. 이 화면은 그대로 두고, 새 탭에서 관리자 로그인을 한 뒤 다시 저장해 주세요.");
      } else {
        setServerError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!saved || saving) return;
    if (!window.confirm(`"${saved.name}" 상품을 삭제할까요?\n삭제하면 되돌릴 수 없습니다. 지난 주문 내역은 남습니다.`)) return;
    setSaving(true);
    try {
      await deleteAdminProduct(saved.id);
    } catch (caught) {
      // 다른 창에서 이미 지웠으면 그대로 목록으로 갑니다.
      if (!(caught instanceof ApiError && caught.status === 404)) {
        setServerError(caught instanceof ApiError ? caught.message : "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        setSaving(false);
        return;
      }
    }
    setLeaving(true);
    showToast("상품을 삭제했습니다.");
    router.replace("/admin/products");
  };

  const handleCancel = () => {
    if (!saved) {
      router.push("/admin/products");
      return;
    }
    setForm(baseline);
    setErrors({});
    setServerError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void save();
  };

  // 입력칸에서 Enter를 눌렀다고 긴 화면이 통째로 저장되지 않게 합니다. 저장은 버튼으로만 합니다.
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
  };

  const errorCount = fields.filter((field) => errors[field]).length;
  const rate = discountRateOf(form);
  const savedStatus = saved?.status;

  const statusCard = (
    <AdminCard title="판매 상태" className="order-1">
      <Segmented
        label="판매 상태"
        value={form.status}
        options={statusOptions}
        disabled={saving}
        onChange={(status) => set("status", status)}
      />
      {form.status !== "ON_SALE" && <p className="mt-2 text-xs text-sub">{statusHint[form.status]}</p>}
    </AdminCard>
  );

  return (
    <form noValidate onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
      <SaveBar
        visible={!saved || dirty}
        message={
          errorCount > 0
            ? `고칠 곳이 ${errorCount}군데 있습니다`
            : saved
              ? "저장하지 않은 변경 사항"
              : copyOf
                ? `"${copyOf.name}" 복사본 · 아직 등록 전`
                : "새 상품 · 아직 등록 전"
        }
        tone={errorCount > 0 ? "error" : "default"}
        saving={saving}
        saveLabel={saved ? "저장" : "등록"}
        onCancel={handleCancel}
        cancelLabel={saved ? "취소" : "나가기"}
      />

      <AdminPageHead
        backHref="/admin/products"
        backLabel="상품 목록"
        title={saved ? saved.name : "새 상품"}
        badge={
          savedStatus && (
            <span
              className={cn(
                "shrink-0 rounded-sm px-2 py-0.5 text-xs",
                savedStatus === "ON_SALE" ? "bg-point-soft text-point-strong" : "bg-surface text-sub",
              )}
            >
              {statusLabel[savedStatus]}
            </span>
          )
        }
        actions={
          saved && (
            <>
              {savedStatus !== "HIDDEN" && (
                <AdminLinkButton href={`/products/${saved.id}`} target="_blank" aria-label="고객 화면에서 보기">
                  <ExternalIcon />
                  <span className="hidden sm:inline">고객 화면</span>
                </AdminLinkButton>
              )}
              <AdminLinkButton href={`/admin/products/new?copy=${saved.id}`} aria-label="복사해서 새로 등록">
                <CopyIcon />
                <span className="hidden sm:inline">복사</span>
              </AdminLinkButton>
              <MoreMenu items={[{ label: "상품 삭제", danger: true, onSelect: () => void handleDelete() }]} />
            </>
          )
        }
      />

      {serverError && (
        <p role="alert" className="mb-4 rounded-lg bg-point-soft px-4 py-3 text-sm text-point-strong">
          {serverError}
        </p>
      )}

      {/* 넓은 화면은 두 단, 폰은 한 단. 폰에서는 자주 바꾸는 판매 상태를 맨 위에 둡니다. */}
      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-4">
        <div className="contents lg:flex lg:flex-col lg:gap-4">
          <AdminCard className="order-2">
            <div className="flex flex-col gap-3.5">
              <AdminField label="상품명" htmlFor={fieldId("name")} error={errors.name}>
                <input
                  id={fieldId("name")}
                  value={form.name}
                  maxLength={MAX_NAME_LENGTH}
                  disabled={saving}
                  aria-invalid={errors.name ? true : undefined}
                  onChange={(event) => set("name", event.target.value)}
                  className={cn(adminInput, errors.name ? "border-danger" : "border-line")}
                />
              </AdminField>
              <AdminField label="설명" htmlFor="product-description">
                <textarea
                  id="product-description"
                  value={form.description}
                  maxLength={5000}
                  disabled={saving}
                  onChange={(event) => set("description", event.target.value)}
                  className={cn(adminInput, "h-32 resize-y border-line py-2")}
                />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard className="order-3">
            <div role="tablist" aria-label="사진 종류" className="-mt-1 mb-3.5 flex gap-4 border-b border-line">
              {(
                [
                  ["main", "대표 사진", form.mainImages.length],
                  ["detail", "상세 이미지", form.detailImages.length],
                ] as const
              ).map(([tab, label, count]) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={photoTab === tab}
                  onClick={() => setPhotoTab(tab)}
                  className={cn(
                    "-mb-px h-9 border-b-2 text-sm",
                    photoTab === tab ? "border-ink font-semibold text-ink" : "border-transparent text-sub hover:text-ink",
                    tab === "main" && errors.mainImages && "text-danger",
                  )}
                >
                  {label} {count > 0 && count}
                </button>
              ))}
            </div>
            {photoTab === "main" ? (
              <ImageListEditor
                id={fieldId("mainImages")}
                label="대표 사진"
                paths={form.mainImages}
                max={10}
                firstBadge="목록 사진"
                disabled={saving}
                error={errors.mainImages}
                onChange={(paths) => set("mainImages", paths)}
              />
            ) : (
              <ImageListEditor
                label="상세 이미지"
                paths={form.detailImages}
                max={20}
                disabled={saving}
                onChange={(paths) => set("detailImages", paths)}
              />
            )}
          </AdminCard>

          <AdminCard title="가격" className="order-4">
            <div className="grid grid-cols-2 gap-3">
              <AdminField label="판매가" htmlFor={fieldId("price")} error={errors.price}>
                <PriceInput
                  id={fieldId("price")}
                  value={form.price}
                  disabled={saving}
                  invalid={Boolean(errors.price)}
                  onChange={(value) => set("price", value)}
                />
              </AdminField>
              <AdminField label="할인 전 가격 (선택)" htmlFor={fieldId("listPrice")} error={errors.listPrice}>
                <PriceInput
                  id={fieldId("listPrice")}
                  value={form.listPrice}
                  disabled={saving}
                  invalid={Boolean(errors.listPrice)}
                  onChange={(value) => set("listPrice", value)}
                />
              </AdminField>
            </div>
            {!errors.listPrice && form.listPrice !== "" && (
              <p className={cn("mt-2 text-xs", rate !== null && rate >= 1 ? "text-point-strong" : "text-sub")}>
                {rate !== null && rate >= 1
                  ? `${rate}% 할인으로 표시됩니다`
                  : "판매가보다 1% 이상 높아야 할인으로 표시됩니다"}
              </p>
            )}
          </AdminCard>

          <AdminCard title="옵션" aside={`${form.options.length}개`} className="order-5">
            <OptionListEditor
              id={fieldId("options")}
              rows={form.options}
              disabled={saving}
              showErrors={Boolean(errors.options)}
              error={errors.options}
              onChange={(rows) => set("options", rows)}
            />
          </AdminCard>

          <div className="order-8">
            <InfoNoticeEditor
              id={fieldId("infoNotice")}
              rows={form.infoNotice}
              disabled={saving}
              showErrors={Boolean(errors.infoNotice)}
              error={errors.infoNotice}
              onChange={(rows) => set("infoNotice", rows)}
            />
          </div>
        </div>

        <div className="contents lg:sticky lg:top-20 lg:flex lg:flex-col lg:gap-4">
          {statusCard}

          <AdminCard title="카테고리" className="order-6">
            <CategoryPicker
              id={fieldId("categoryIds")}
              value={form.categoryIds}
              disabled={saving}
              error={errors.categoryIds}
              onChange={(ids) => set("categoryIds", ids)}
            />
          </AdminCard>

          <AdminCard title="표시" className="order-7">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm text-ink">주문 후 제작</p>
                  <p className="text-xs text-sub">&quot;2~3일 내 발송&quot;으로 표시</p>
                </div>
                <Switch
                  label="주문 후 제작"
                  checked={form.madeToOrder}
                  disabled={saving}
                  onChange={(checked) => set("madeToOrder", checked)}
                />
              </div>
              <AdminField
                label="노출 순서"
                htmlFor={fieldId("displayOrder")}
                error={errors.displayOrder}
                note="작을수록 앞"
              >
                <div className="w-24">
                <input
                  id={fieldId("displayOrder")}
                  inputMode="numeric"
                  value={form.displayOrder}
                  disabled={saving}
                  aria-invalid={errors.displayOrder ? true : undefined}
                  onChange={(event) => set("displayOrder", digitsOnly(event.target.value).slice(0, 4))}
                  className={cn(adminInput, errors.displayOrder ? "border-danger" : "border-line")}
                />
                </div>
              </AdminField>
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}

function PriceInput({
  id,
  value,
  disabled,
  invalid,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (digits: string) => void;
}) {
  return (
    <div className="relative">
      <input
        id={id}
        inputMode="numeric"
        value={withCommas(value)}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(event) => onChange(digitsOnly(event.target.value).slice(0, 8))}
        className={cn(adminInput, "pr-8 text-right", invalid ? "border-danger" : "border-line")}
      />
      <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-sub">
        원
      </span>
    </div>
  );
}

function ExternalIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-3.5">
      <path d="M9 2.5h4.5V7M13.5 2.5L7 9M11.5 9.5v3.5h-9v-9H6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CopyIcon() {
  return <Icon name="copy" className="size-3.5" />;
}
