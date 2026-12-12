// 첫 화면 집 바깥에만 내리는 눈. 집 벽과 꼬리말이 흰 바탕이라 그 뒤로 가려지고, 하늘과 양옆 여백에만 보입니다.
// 서버와 브라우저의 그림이 같도록 눈송이 자리는 무작위가 아니라 정해 둔 값으로 둡니다.
const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 8 + (i % 3) * 2,
  duration: 14 + ((i * 7) % 9),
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
        <svg
          key={i}
          viewBox="0 0 12 12"
          className={`snowflake absolute -top-4 stroke-outline ${flake.wideOnly ? "hidden md:block" : ""}`}
          strokeWidth="1.2"
          strokeLinecap="round"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
        >
          {/* 선으로 그린 눈 결정. 지붕·구름과 같은 그림체입니다. */}
          <path d="M6 1v10M1.7 3.5l8.6 5M1.7 8.5l8.6-5" />
        </svg>
      ))}
    </div>
  );
}
