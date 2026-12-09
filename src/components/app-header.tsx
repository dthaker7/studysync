import Link from "next/link";
import { Logo } from "./logo";
import { signOut } from "@/app/auth/actions";

export function AppHeader({ name = "Student", active = "dashboard" }: { name?: string; active?: string }) {
  const initials = name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="app-header">
      <Logo />
      <nav className="app-nav" aria-label="Main navigation">
        <Link className={active === "dashboard" ? "active" : ""} aria-current={active === "dashboard" ? "page" : undefined} href="/dashboard">Dashboard</Link>
        <Link className={active === "find" ? "active" : ""} aria-current={active === "find" ? "page" : undefined} href="/find-groups">Find groups</Link>
        <Link className={active === "availability" ? "active" : ""} aria-current={active === "availability" ? "page" : undefined} href="/availability">Availability</Link>
      </nav>
      <div className="user-chip">
        <span className="avatar">{initials}</span>
        <span>{name}</span>
        <form action={signOut}><button className="logout-button" type="submit">Log out</button></form>
      </div>
    </header>
  );
}
