import Link from "next/link";
import { ROLE_LABEL } from "@/lib/constants";
import type { CurrentUser } from "@/lib/session";
import { LogoutButton } from "./LogoutButton";
import { NavLink } from "./NavLink";

interface NavItem {
  href: string;
  text: string;
}

function linksFor(user: CurrentUser): NavItem[] {
  const common: NavItem[] = [
    { href: "/search", text: "搜尋物品" },
    { href: "/items/new/found", text: "登記拾獲物" },
    { href: "/items/new/lost", text: "登記遺失物" },
    { href: "/items/mine", text: "我的登記" },
    { href: "/claims/mine", text: "我的認領紀錄" },
  ];
  if (user.role === "STAFF") {
    return [...common, { href: "/handovers", text: "物品交接" }, { href: "/admin/items", text: "物品管理" }];
  }
  if (user.role === "ADMIN") {
    return [
      ...common,
      { href: "/admin/reviews", text: "審核" },
      { href: "/handovers", text: "物品交接" },
      { href: "/admin/items", text: "物品管理" },
      { href: "/reports", text: "報表" },
      { href: "/admin/users", text: "使用者" },
    ];
  }
  return common;
}

export function Nav({ user }: { user: CurrentUser | null }) {
  return (
    <header className="no-print border-b border-rule bg-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 py-2 font-bold no-underline">
          <span className="tag" aria-hidden="true">LF</span>
          <span className="text-lg">校園失物招領</span>
        </Link>
        {user ? (
          <>
            <nav aria-label="主要選單" className="flex flex-1 flex-wrap items-center">
              {linksFor(user).map((l) => (
                <NavLink key={l.href} href={l.href}>
                  {l.text}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-3 py-1 text-sm">
              <span>
                {user.name}
                <span className="ml-1 text-ink-soft">（{ROLE_LABEL[user.role]}）</span>
              </span>
              <LogoutButton />
            </div>
          </>
        ) : null}
      </div>
    </header>
  );
}
