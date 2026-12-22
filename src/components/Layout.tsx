import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Icon } from "./Icon";

export type Route = "order" | "items" | "documents";
type Theme = "light" | "dark";

const THEME_STORAGE_KEY = "buyer-cabinet-theme-v1";
const APP_STYLE: CSSProperties & {
  "--warehouse-hero-image": string;
} = {
  "--warehouse-hero-image": `url("${
    import.meta.env.BASE_URL
  }warehouse-hero.webp")`,
};

const NAV: { id: Route; label: string }[] = [
  { id: "order", label: "Мои заявки" },
  { id: "items", label: "Товары" },
  { id: "documents", label: "Документы" },
];

function readTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

export function Layout({
  route,
  onNavigate,
  children,
}: {
  route: Route;
  onNavigate: (route: Route) => void;
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const accountRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.warn("Не удалось сохранить тему оформления:", error);
    }
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!accountMenuOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccountMenuOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountMenuOpen]);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!mobileNavRef.current?.contains(event.target as Node)) {
        setMobileNavOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileNavOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [route]);

  function showPlaceholderToast(message: string) {
    setAccountMenuOpen(false);
    setToast(message);
  }

  function toggleTheme() {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
    setAccountMenuOpen(false);
    setToast(
      theme === "dark" ? "Включена светлая тема" : "Включена тёмная тема"
    );
  }

  function handleNavigate(next: Route) {
    setMobileNavOpen(false);
    onNavigate(next);
  }

  return (
    <div className="app-shell" id="top" style={APP_STYLE}>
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
            onClick={(event) => {
              event.preventDefault();
              handleNavigate("order");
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
                onClick={(event) => {
                  event.preventDefault();
                  handleNavigate(item.id);
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mobile-nav-area" ref={mobileNavRef}>
            <button
              className="mobile-menu-btn"
              type="button"
              aria-label="Открыть меню разделов"
              aria-haspopup="menu"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <span className="mobile-menu-bars" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </button>
            {mobileNavOpen && (
              <nav className="mobile-nav" aria-label="Разделы кабинета">
                {NAV.map((item) => (
                  <a
                    key={item.id}
                    className={`mobile-nav-link ${
                      route === item.id ? "mobile-nav-link-active" : ""
                    }`}
                    href={`#/${item.id}`}
                    aria-current={route === item.id ? "page" : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      handleNavigate(item.id);
                    }}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            )}
          </div>

          <div className="account-area" ref={accountRef}>
            <button
              className="account-chip"
              type="button"
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              aria-label="Меню аккаунта: Учебный покупатель"
              onClick={() => setAccountMenuOpen((open) => !open)}
            >
              <span className="account-avatar">
                <Icon name="user" size={18} />
              </span>
              <span className="account-name">Учебный покупатель</span>
              <Icon name="chevron" size={15} className="account-chevron" />
            </button>
            {accountMenuOpen && (
              <div
                className="account-menu"
                role="menu"
                aria-label="Меню аккаунта"
              >
                <div className="account-menu-heading">
                  <strong>Учебный покупатель</strong>
                  <span>Демо-аккаунт</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    showPlaceholderToast(
                      "Профиль доступен в демонстрационном режиме."
                    )
                  }
                >
                  <Icon name="user" size={16} /> Профиль
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    showPlaceholderToast(
                      "Настройки аккаунта пока доступны как демо-заглушка."
                    )
                  }
                >
                  <Icon name="receipt" size={16} /> Настройки
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={theme === "dark"}
                  onClick={toggleTheme}
                >
                  <span className="theme-switch-indicator" aria-hidden="true">
                    {theme === "dark" ? "☾" : "☼"}
                  </span>
                  {theme === "dark" ? "Светлая тема" : "Тёмная тема"}
                  <span
                    className={`theme-switch-pill ${
                      theme === "dark" ? "is-on" : ""
                    }`}
                  />
                </button>
                <div className="account-menu-divider" />
                <button
                  className="account-menu-logout"
                  type="button"
                  role="menuitem"
                  onClick={() =>
                    showPlaceholderToast(
                      "Выход отключён: это демонстрационный кабинет."
                    )
                  }
                >
                  <Icon name="shield" size={16} /> Выйти
                </button>
              </div>
            )}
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

      {toast && (
        <div className="app-toast" role="status" aria-live="polite">
          <Icon name="info" size={17} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
