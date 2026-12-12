"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import {
  ApiError,
  createAdminProduct,
  updateAdminProduct,
  type AdminProductDetail,
  type AdminProductStatus,
} from "@/lib/api";
import { formatPrice } from "@/lib/format";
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

function fromProduct(product: AdminProductDetail | null): FormState {
  if (!product) {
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

/** 화면에서 먼저 확인하는 것. 서버가 다시 확인하고, 서버의 문구가 최종입니다. */
function validate(form: FormState): string | null {
  if (!form.name.trim()) return "상품명을 입력해 주세요.";
  if (form.price === "") return "가격을 입력해 주세요.";
  if (form.listPrice !== "" && (discountRateOf(form) ?? 0) < 1) {
    return "정가는 가격보다 1% 이상 높게 입력해 주세요. 할인하지 않으면 비워 두세요.";
  }
  if (form.displayOrder === "") return "노출 순서를 입력해 주세요.";
  if (form.status !== "HIDDEN" && form.mainImages.length === 0) {
    return "숨김이 아닌 상품은 대표 사진이 1장 이상 있어야 합니다.";
  }
  if (form.options.some((option) => !option.name.trim())) return "옵션명을 모두 입력해 주세요.";
  if (form.options.some((option) => option.extraPrice === "")) return "옵션 추가금을 모두 입력해 주세요. 없으면 0입니다.";
  if (form.infoNotice.some((row) => !row.label.trim() || !row.value.trim())) {
    return "상품 정보 고시의 항목명과 내용을 모두 입력해 주세요. 쓰지 않는 항목은 지워 주세요.";
  }
  return null;
}

const digitsOnly = (value: string) => value.replace(/\D/g, "");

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
  return `${formatPrice(Number(form.listPrice))} · ${rate}% 할인으로 보입니다`;
}

/** 상품 등록·수정 (A-02, A-03, A-04, P-09, P-10) */
export function ProductForm({ product }: { product: AdminProductDetail | null }) {
  const router = useRouter();
  const [saved, setSaved] = useState<AdminProductDetail | null>(product);
  const [form, setForm] = useState<FormState>(() => fromProduct(product));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setNotice(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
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
        router.replace(`/admin/products/${result.id}?saved=1`);
        return;
      }
      // 새로 만든 옵션에 서버가 붙인 ID를 받아 와야 다음 저장 때 같은 옵션이 또 생기지 않습니다.
      setSaved(result);
      setForm(fromProduct(result));
      setNotice("저장했습니다.");
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) {
        setError("로그인이 풀렸습니다. 이 화면은 그대로 두고, 새 탭에서 관리자 로그인을 한 뒤 다시 저장해 주세요.");
      } else {
        setError(caught instanceof ApiError ? caught.message : "저장하지 못했습니다. 다시 시도해 주세요.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <Link href="/admin/products" className="text-xs text-sub hover:text-point">
          ← 상품 목록
        </Link>
        <h1 className="text-lg font-semibold text-ink">{saved ? saved.name : "새 상품 등록"}</h1>
        {saved && (
          <Link
            href={`/products/${saved.id}`}
            target="_blank"
            className="text-xs text-point underline underline-offset-2"
          >
            고객 화면에서 보기
          </Link>
        )}
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-ink">기본 정보</h2>
        <Input
          label="상품명"
          value={form.name}
          maxLength={100}
          disabled={saving}
          onChange={(event) => set("name", event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="가격 (원)"
            inputMode="numeric"
            value={form.price}
            disabled={saving}
            hint={form.price ? `${formatPrice(Number(form.price))} · 손님이 내는 가격` : "손님이 내는 가격"}
            onChange={(event) => set("price", digitsOnly(event.target.value))}
          />
          <Input
            label="정가 (원, 할인할 때만)"
            inputMode="numeric"
            value={form.listPrice}
            disabled={saving}
            hint={listPriceHint(form)}
            onChange={(event) => set("listPrice", digitsOnly(event.target.value))}
          />
          <Input
            label="노출 순서"
            inputMode="numeric"
            value={form.displayOrder}
            disabled={saving}
            hint="작을수록 앞에 보입니다."
            onChange={(event) => set("displayOrder", digitsOnly(event.target.value).slice(0, 4))}
          />
        </div>
        <CategoryPicker
          value={form.categoryIds}
          disabled={saving}
          onChange={(ids) => set("categoryIds", ids)}
        />
        <Select
          label="판매 상태"
          value={form.status}
          disabled={saving}
          onChange={(event) => set("status", event.target.value as AdminProductStatus)}
        >
          {(Object.keys(statusLabel) as AdminProductStatus[]).map((status) => (
            <option key={status} value={status}>
              {statusLabel[status]}
            </option>
          ))}
        </Select>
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
          hint={`${form.description.length} / 5,000자`}
          onChange={(event) => set("description", event.target.value)}
        />
      </section>

      <section className="flex flex-col gap-6 border-t border-line pt-6">
        <h2 className="text-base font-semibold text-ink">사진</h2>
        <ImageListEditor
          label="대표 사진"
          hint="첫 번째 사진이 상품 목록의 사진이 됩니다. 정사각형으로 잘려 보입니다. JPG·PNG·WebP, 장당 5MB 이하."
          paths={form.mainImages}
          max={10}
          disabled={saving}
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
        <OptionListEditor rows={form.options} disabled={saving} onChange={(rows) => set("options", rows)} />
      </section>

      <section className="border-t border-line pt-6">
        <InfoNoticeEditor rows={form.infoNotice} disabled={saving} onChange={(rows) => set("infoNotice", rows)} />
      </section>

      <div className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-white py-4">
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-point-strong">
            {notice}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth disabled={saving}>
          {saving ? "저장하고 있습니다" : saved ? "저장" : "등록"}
        </Button>
      </div>
    </form>
  );
}
