import type { ReactNode } from "react";
import { Icon } from "./Icon";

export type Route = "order" | "items" | "documents";

const NAV: { id: Route; label: string }[] = [
  { id: "order", label: "Мои заявки" },
  { id: "items", label: "Товары" },
  { id: "documents", label: "Документы" },
];

export function Layout({
  route,
  onNavigate,
  children,
}: {
  route: Route;
  onNavigate: (route: Route) => void;
  children: ReactNode;
}) {
  return (
    <div className="app-shell" id="top">
      <div className="topline">
        <div className="container topline-inner">
          <span>
            <Icon name="shield" size={14} /> Надёжные поставки для вашего
            бизнеса
          </span>
          <span>
            Персональный кабинет покупателя <b>·</b> Поддержка: пн–пт,
            9:00–18:00
          </span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a
            className="brand"
            href="#/order"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("order");
            }}
            aria-label="Техноснаб — главная"
          >
            <span className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-copy">
              <strong>ТЕХНОСНАБ</strong>
              <small>СНАБЖЕНИЕ БЕЗ ЛИШНИХ ХЛОПОТ</small>
            </span>
          </a>

          <nav className="header-nav" aria-label="Основная навигация">
            {NAV.map((item) => (
              <a
                key={item.id}
                className={`nav-link ${
                  route === item.id ? "nav-link-active" : ""
                }`}
                href={`#/${item.id}`}
                aria-current={route === item.id ? "page" : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="account-chip">
            <span className="account-avatar">
              <Icon name="user" size={18} />
            </span>
            <span className="account-name">Учебный покупатель</span>
            <Icon name="chevron" size={15} className="account-chevron" />
          </div>
        </div>
      </header>

      <main className="container page-content">{children}</main>

      <footer className="site-footer container">
        <div className="footer-brand">
          <span className="footer-brand-mark">Т</span>
          <strong>ТЕХНОСНАБ</strong>
        </div>
        <span>© Кабинет покупателя</span>
        <span className="footer-note">
          <Icon name="shield" size={14} /> Защищённое соединение
        </span>
      </footer>
    </div>
  );
}
