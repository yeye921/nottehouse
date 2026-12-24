"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Textarea } from "@/components/ui/Textarea";
import {
  ApiError,
  requestReturn,
  uploadReturnPhoto,
  type OrderLookupResponse,
  type ReturnReason,
  type ReturnType,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { returnReasonLabel, returnTypeLabel } from "@/lib/order-labels";

const MAX_PHOTOS = 3;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_DETAIL = 500;

type ReturnRequestFormProps = {
  order: OrderLookupResponse;
  /** 비회원 조회에서 입력한 번호. 회원의 내 주문은 비워 둡니다. */
  phone?: string;
  onDone: (order: OrderLookupResponse) => void;
};

type Photo = { file: File; preview: string };

const choiceClass = (selected: boolean) =>
  cn(
    "flex min-h-12 cursor-pointer items-center gap-3 rounded-md border bg-white px-4 text-sm text-ink transition-colors",
    selected ? "border-ink" : "border-control hover:border-mute",
  );

/** 반품·교환 신청 (PAY-11). 사진은 신청 버튼을 누를 때 한 장씩 올린 뒤 신청합니다. */
export function ReturnRequestForm({ order, phone, onDone }: ReturnRequestFormProps) {
  const photoInputId = useId();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const returnableItems = order.items.filter((item) => item.returnableQuantity > 0);
  const [type, setType] = useState<ReturnType | null>(null);
  // 주문 상품 번호 → 고른 수량. 고르지 않은 상품은 담지 않습니다.
  const [quantities, setQuantities] = useState<Record<number, number>>(() =>
    returnableItems.length === 1 ? { [returnableItems[0].orderItemId]: returnableItems[0].returnableQuantity } : {},
  );
  const [reason, setReason] = useState<ReturnReason | null>(null);
  const [detail, setDetail] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const detailRequired = reason === "OTHER" || type === "EXCHANGE";
  const selectedItems = useMemo(
    () => Object.entries(quantities).map(([orderItemId, quantity]) => ({ orderItemId: Number(orderItemId), quantity })),
    [quantities],
  );

  // 미리보기 주소는 창을 닫거나 사진을 지울 때 풀어 줍니다.
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.preview)), []);

  const toggleItem = (orderItemId: number, max: number) => {
    setError(null);
    setQuantities((current) => {
      const next = { ...current };
      if (next[orderItemId]) delete next[orderItemId];
      else next[orderItemId] = max;
      return next;
    });
  };

  const addPhotos = (files: File[]) => {
    setPhotoError(null);
    const room = MAX_PHOTOS - photos.length;
    const added: Photo[] = [];
    for (const file of files) {
      if (added.length >= room) {
        setPhotoError(`사진은 ${MAX_PHOTOS}장까지 붙일 수 있습니다.`);
        break;
      }
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setPhotoError("JPG, PNG, WebP 사진만 붙일 수 있습니다.");
        continue;
      }
      if (file.size > MAX_BYTES) {
        setPhotoError("사진은 한 장에 5MB까지 붙일 수 있습니다.");
        continue;
      }
      added.push({ file, preview: URL.createObjectURL(file) });
    }
    setPhotos((current) => [...current, ...added]);
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].preview);
      return current.filter((_, i) => i !== index);
    });
    setPhotoError(null);
  };

  const handleSubmit = async () => {
    if (!type) return setError("반품인지 교환인지 골라 주세요.");
    if (selectedItems.length === 0) return setError("돌려보낼 상품을 골라 주세요.");
    if (!reason) return setError("사유를 골라 주세요.");
    if (detailRequired && !detail.trim()) {
      return setError(type === "EXCHANGE" ? "어떤 옵션으로 바꿀지 적어 주세요." : "기타 사유를 적어 주세요.");
    }
    setSubmitting(true);
    setError(null);
    try {
      const photoKeys: string[] = [];
      for (const photo of photos) {
        photoKeys.push((await uploadReturnPhoto(order.orderNumber, phone, photo.file)).photoKey);
      }
      onDone(
        await requestReturn(order.orderNumber, phone, {
          type,
          reason,
          detail: detail.trim() || undefined,
          items: selectedItems,
          photoKeys,
        }),
      );
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "신청하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-2">
      <fieldset className="flex flex-col gap-2" disabled={submitting}>
        <legend className="mb-2 text-sm font-semibold text-ink">신청 종류</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(returnTypeLabel) as ReturnType[]).map((value) => (
            <label key={value} className={cn(choiceClass(type === value), "justify-center")}>
              <input
                type="radio"
                name="return-type"
                value={value}
                checked={type === value}
                onChange={() => {
                  setType(value);
                  setError(null);
                }}
                className="sr-only"
              />
              {returnTypeLabel[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2" disabled={submitting}>
        <legend className="mb-2 text-sm font-semibold text-ink">돌려보낼 상품</legend>
        <ul className="flex flex-col gap-2">
          {returnableItems.map((item) => {
            const selected = quantities[item.orderItemId] !== undefined;
            return (
              <li
                key={item.orderItemId}
                className={cn(
                  "flex flex-col gap-3 rounded-lg border bg-white px-4 py-3",
                  selected ? "border-ink" : "border-line",
                )}
              >
                <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleItem(item.orderItemId, item.returnableQuantity)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-point"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span>{item.productName}</span>
                    <span className="text-xs text-sub">
                      {item.optionName} · 신청할 수 있는 수량 {item.returnableQuantity}개
                    </span>
                  </span>
                </label>
                {selected && item.returnableQuantity > 1 && (
                  <div className="flex items-center justify-between pl-7 text-sm text-sub">
                    수량
                    <QuantityStepper
                      label={`${item.productName} 신청 수량`}
                      value={quantities[item.orderItemId]}
                      min={1}
                      max={item.returnableQuantity}
                      disabled={submitting}
                      onChange={(value) => setQuantities((current) => ({ ...current, [item.orderItemId]: value }))}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <fieldset className="flex flex-col gap-2" disabled={submitting}>
        <legend className="mb-2 text-sm font-semibold text-ink">사유</legend>
        {/* 넓은 창에서는 사유를 한 줄에 둘씩 놓아 창 높이를 줄입니다. */}
        <div className="grid gap-2 md:grid-cols-2">
          {(Object.keys(returnReasonLabel) as ReturnReason[]).map((value) => (
            <label key={value} className={choiceClass(reason === value)}>
              <input
                type="radio"
                name="return-reason"
                value={value}
                checked={reason === value}
                onChange={() => {
                  setReason(value);
                  setError(null);
                }}
                className="h-4 w-4 accent-point"
              />
              {returnReasonLabel[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <Textarea
        label={detailRequired ? "설명 (필수)" : "설명 (선택)"}
        placeholder={
          type === "EXCHANGE"
            ? "어떤 옵션으로 바꿀지 적어 주세요. 예: HMX V0-T로 바꿔 주세요"
            : "상품 상태나 사유를 적어 주세요"
        }
        maxLength={MAX_DETAIL}
        value={detail}
        disabled={submitting}
        hint={`${detail.length} / ${MAX_DETAIL}자`}
        onChange={(event) => {
          setDetail(event.target.value);
          setError(null);
        }}
      />

      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-ink">
          사진 <span className="font-normal text-sub">(선택, {MAX_PHOTOS}장까지)</span>
        </p>
        <p className="text-xs text-sub">불량이나 잘못 온 상품은 사진을 붙여 주시면 더 빨리 확인할 수 있습니다.</p>
        <div className="flex flex-wrap gap-2">
          {photos.map((photo, index) => (
            <div key={photo.preview} className="relative h-20 w-20 overflow-hidden rounded-md bg-surface">
              {/* 올리기 전 내 기기의 사진이라 next/image 를 쓰지 않습니다. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.preview} alt={`붙인 사진 ${index + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                aria-label={`사진 ${index + 1} 빼기`}
                disabled={submitting}
                onClick={() => removePhoto(index)}
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white"
              >
                <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label
              htmlFor={photoInputId}
              className={cn(
                "flex h-20 w-20 cursor-pointer items-center justify-center rounded-md border border-dashed border-line text-xs text-sub hover:border-ink",
                submitting && "cursor-not-allowed opacity-50",
              )}
            >
              사진 추가
            </label>
          )}
          <input
            ref={photoInputRef}
            id={photoInputId}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            multiple
            disabled={submitting}
            className="sr-only"
            onChange={(event) => {
              addPhotos(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>
        {photoError && <p className="text-xs text-danger">{photoError}</p>}
      </div>

      <ul className="flex list-disc flex-col gap-1 rounded-lg bg-surface py-3 pl-8 pr-4 text-xs text-sub">
        <li>단순 변심은 반품 배송비를 고객이 부담합니다. 불량이나 잘못 온 상품은 회사가 부담합니다.</li>
        <li>신청을 확인한 뒤 택배 기사님이 상품을 가지러 방문합니다.</li>
        <li>
          자세한 기준은{" "}
          <Link href="/policy" className="text-point underline underline-offset-2">
            배송·교환·반품 안내
          </Link>
          에서 볼 수 있습니다.
        </li>
      </ul>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {/* 창 안이 길어 스크롤돼도 신청 버튼은 창 아래에 붙어 있게 합니다. */}
      <div className="sticky -bottom-5 -mx-5 -mb-5 bg-white px-5 pb-5 pt-3 md:-bottom-8 md:-mx-8 md:-mb-8 md:px-8 md:pb-8">
        <Button size="lg" fullWidth disabled={submitting} onClick={handleSubmit}>
          {submitting ? "신청하고 있습니다" : "신청하기"}
        </Button>
      </div>
    </div>
  );
}
