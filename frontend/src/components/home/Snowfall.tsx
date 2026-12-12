// 첫 화면 집 바깥에만 내리는 눈. 집 벽과 꼬리말이 흰 바탕이라 그 뒤로 가려지고, 하늘과 양옆 여백에만 보입니다.
// 서버와 브라우저의 그림이 같도록 눈송이 자리는 무작위가 아니라 정해 둔 값으로 둡니다.
const FLAKES = Array.from({ length: 44 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 5 + (i % 4),
  duration: 18 + ((i * 7) % 9) * 1.5,
  delay: -((i * 5.3) % 33),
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
          // 1px보다 얇은 테두리는 자리마다 보였다 말았다 해서, 테두리 대신 그림자로 눈송이를 드러냅니다.
          className={`snowflake absolute -top-2 rounded-full bg-white shadow-snow ${flake.wideOnly ? "hidden md:block" : ""}`}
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
