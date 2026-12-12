// 첫 화면 집 바깥에만 내리는 눈. 집 벽과 꼬리말이 흰 바탕이라 그 뒤로 가려지고, 하늘과 양옆 여백에만 보입니다.
// 서버와 브라우저의 그림이 같도록 눈송이 자리는 무작위가 아니라 정해 둔 값으로 둡니다.
const FLAKES = Array.from({ length: 44 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 4 + (i % 4),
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
          // 하늘 아래 옅은 회색 바탕에서도 화면 끝까지 눈이 보이도록 회색 테두리를 둡니다.
          className={`snowflake absolute -top-2 rounded-full bg-white ring-[0.75px] ring-outline/55 ${flake.wideOnly ? "hidden md:block" : ""}`}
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
