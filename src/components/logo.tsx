import Link from "next/link";

export function Logo() {
  return (
    <Link className="logo" href="/" aria-label="StudySync home">
      <span className="logo-mark">S</span>
      <span>StudySync</span>
    </Link>
  );
}
