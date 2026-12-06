import { Fragment } from "react";

const PLACEHOLDER = /(\(확정 전[^)]*\))/;

/** 문구 속 "(확정 전 …)" 부분을 빨간 글씨로 보여 줍니다. 공개 전에 채워야 할 곳을 놓치지 않게 하기 위해서입니다. */
export function PolicyText({ text }: { text: string }) {
  return (
    <>
      {text.split(PLACEHOLDER).map((part, index) =>
        PLACEHOLDER.test(part) ? (
          <span key={index} className="text-danger">
            {part}
          </span>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}
