import type { PolicyDocument } from "@/content/policies";
import { PolicyText } from "./PolicyText";

/** 이용약관·개인정보처리방침·배송교환반품 안내를 같은 모양으로 보여 줍니다. */
export function PolicyView({ document }: { document: PolicyDocument }) {
  return (
    <article className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-lg font-semibold text-ink">{document.title}</h1>
        <p className="text-xs text-sub">
          시행일 {document.effectiveDate ?? <span className="text-danger">(확정 전)</span>}
        </p>
        {document.draft && (
          <p role="note" className="rounded-md bg-surface px-4 py-3 text-sm text-ink">
            문구를 확정하기 전의 임시 내용입니다. 빨간 글씨 부분은 아직 정해지지 않았습니다.
          </p>
        )}
        {document.intro && (
          <p className="text-sm text-ink">
            <PolicyText text={document.intro} />
          </p>
        )}
      </header>

      {document.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-2">
          <h2 className="text-base font-semibold text-ink">{section.heading}</h2>
          {section.paragraphs?.map((paragraph) => (
            <p key={paragraph} className="text-sm leading-relaxed text-ink">
              <PolicyText text={paragraph} />
            </p>
          ))}
          {section.items && (
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-ink">
              {section.items.map((item) => (
                <li key={item}>
                  <PolicyText text={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
