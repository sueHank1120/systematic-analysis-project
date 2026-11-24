"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/client-api";
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from "@/lib/constants";
import { Field } from "./Field";

interface Option {
  id: number;
  name: string;
}

interface Props {
  type: "LOST" | "FOUND";
  categories: Option[];
  locations: Option[];
  /** 服務台與管理員登記的拾獲物不需要審核 */
  autoApproved: boolean;
}

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

function localToday(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function ItemForm({ type, categories, locations, autoApproved }: Props) {
  const router = useRouter();
  const isFound = type === "FOUND";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [photoNames, setPhotoNames] = useState<string[]>([]);

  function checkPhotos(files: FileList | null): string | undefined {
    if (!files || files.length === 0) return undefined;
    if (files.length > MAX_PHOTOS) return `最多只能上傳 ${MAX_PHOTOS} 張照片`;
    for (const f of Array.from(files)) {
      if (!ALLOWED.includes(f.type)) return `「${f.name}」格式不支援，請使用 JPG、PNG 或 WebP`;
      if (f.size > MAX_PHOTO_BYTES) return `「${f.name}」超過 5 MB，請縮小後再上傳`;
    }
    return undefined;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(undefined);
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("itemType", type);

    const photoInput = form.elements.namedItem("photos") as HTMLInputElement;
    const photoError = checkPhotos(photoInput.files);
    if (photoError) {
      setFields({ photos: photoError });
      return;
    }
    setFields({});
    setBusy(true);

    const res = await apiFetch<{ id: number }>("/api/items", { method: "POST", body: fd });
    if (res.ok && res.data) {
      router.push(`/items/${res.data.id}?created=1`);
      router.refresh();
      return;
    }
    setBusy(false);
    setFields(res.fields ?? {});
    setError(res.fields && Object.keys(res.fields).length ? "請修正標示的欄位後再送出" : res.error);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-label={isFound ? "拾獲物品登記表單" : "遺失物品登記表單"}>
      {error ? (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      ) : null}

      <Field id="name" label="物品名稱" required error={fields.name} hint="2 到 50 個字，例如「黑色皮夾」">
        {(p) => <input {...p} name="name" className="input" maxLength={50} required />}
      </Field>

      <Field id="categoryId" label="物品分類" required error={fields.categoryId}>
        {(p) => (
          <select {...p} name="categoryId" className="input" required defaultValue="">
            <option value="" disabled>
              請選擇分類
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field id="locationId" label={isFound ? "拾獲地點" : "遺失地點"} required error={fields.locationId}>
        {(p) => (
          <select {...p} name="locationId" className="input" required defaultValue="">
            <option value="" disabled>
              請選擇地點
            </option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        )}
      </Field>

      <Field
        id="date"
        label={isFound ? "拾獲日期" : "遺失日期"}
        required
        error={fields.date}
        hint="不可晚於今天，也不可早於一年前"
      >
        {(p) => <input {...p} name="date" type="date" className="input" max={localToday()} required />}
      </Field>

      <Field
        id="description"
        label="物品描述"
        required
        error={fields.description}
        hint={
          isFound
            ? "10 到 500 個字。寫出顏色、品牌、外觀，但請不要寫出只有失主才知道的細節，那些放在下方「隱藏特徵」。"
            : "10 到 500 個字。寫出顏色、品牌、外觀與可辨識的特徵。"
        }
      >
        {(p) => <textarea {...p} name="description" className="input" maxLength={500} required />}
      </Field>

      {isFound ? (
        <Field
          id="secretFeature"
          label="隱藏特徵"
          error={fields.secretFeature}
          hint="選填，最多 200 個字。只有管理員與服務台看得到，用來核對認領者說的是否正確，例如鎖定畫面內容、內附物品。"
        >
          {(p) => <textarea {...p} name="secretFeature" className="input" maxLength={200} />}
        </Field>
      ) : null}

      <Field
        id="photos"
        label="物品照片"
        error={fields.photos}
        hint={`選填，最多 ${MAX_PHOTOS} 張，每張不超過 5 MB，格式為 JPG、PNG 或 WebP。`}
      >
        {(p) => (
          <>
            <input
              {...p}
              name="photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="input py-2"
              onChange={(e) => setPhotoNames(Array.from(e.target.files ?? []).map((f) => f.name))}
            />
            {photoNames.length > 0 ? (
              <p className="mt-1 text-sm text-ink-soft">已選擇：{photoNames.join("、")}</p>
            ) : null}
          </>
        )}
      </Field>

      {isFound ? (
        <p className="alert alert-info">
          {autoApproved
            ? "你的身分可以直接公開拾獲物，送出後會立刻出現在搜尋結果。"
            : "送出後需要經管理員審核，通過後才會公開。拾獲的貴重物品也請盡快交到服務台。"}
        </p>
      ) : null}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? "送出中…" : isFound ? "送出拾獲登記" : "送出遺失登記"}
      </button>
    </form>
  );
}
