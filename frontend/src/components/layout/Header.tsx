import { HeaderNav } from "./HeaderNav";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-page items-center justify-between px-4 md:h-[4.5rem]">
        <Logo />
        <HeaderNav />
      </div>
    </header>
  );
}
