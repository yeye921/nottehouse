/** 좁은 화면에서는 화면 끝까지 이어지는 옅은 회색 띠(부모의 px-4만큼 밖으로 뺌), 넓은 화면에서는 옅은 선 한 줄로 칸을 나눕니다. */
export function SectionBand() {
  return <div aria-hidden className="-mx-4 h-2 bg-surface md:mx-0 md:h-px md:bg-line" />;
}
