// 첫 화면 집 바깥에만 내리는 눈. 집 벽과 꼬리말이 흰 바탕이라 그 뒤로 가려지고, 하늘과 양옆 여백에만 보입니다.
// 서버와 브라우저의 그림이 같도록 눈송이 자리는 무작위가 아니라 정해 둔 값으로 둡니다.
const FLAKES = Array.from({ length: 30 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 3 + (i % 3),
  duration: 12 + ((i * 7) % 9),
  delay: -((i * 5.3) % 22),
  // 좁은 화면에서는 절반만 둡니다.
  wideOnly: i % 2 === 1,
}));

export function Snowfall() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden motion-reduce:hidden"
    >
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          // 하늘을 벗어나 옅은 회색 바탕 위로 내려와도 보이도록 아주 옅은 테두리를 둡니다.
          className={`snowflake absolute -top-2 rounded-full bg-white ring-[0.5px] ring-outline/40 ${flake.wideOnly ? "hidden md:block" : ""}`}
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
