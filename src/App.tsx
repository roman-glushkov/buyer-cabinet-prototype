import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import orderData from './data/order.json';

type ItemStatus = 'matched' | 'pending';
type IconName =
  | 'user'
  | 'building'
  | 'pin'
  | 'mail'
  | 'receipt'
  | 'clipboard'
  | 'check'
  | 'search'
  | 'package'
  | 'file'
  | 'truck'
  | 'clock'
  | 'info'
  | 'chevron'
  | 'download'
  | 'shield'
  | 'sparkles'
  | 'box'
  | 'wallet'
  | 'calendar';

interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
}

interface Order {
  number: string;
  paymentStatus: 'paid' | 'unpaid';
  processedCount: number;
  totalCount: number;
  currency: 'RUB';
  totalKopecks: number;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
    isFictional: boolean;
    note: string;
  };
  invoice: {
    number: string;
    filename: string;
    url: string;
    isTraining: boolean;
    note: string;
  };
  items: OrderItem[];
  processingNote: string;
}

const order = orderData as Order;

const workflow = [
  {
    title: 'Заявка получена',
    description: 'Заявка зарегистрирована. Состав проверен и передан специалисту.',
    icon: 'clipboard' as const,
  },
  {
    title: 'Подбор товаров',
    description: 'Подбираем товары поставщиков и проверяем наличие. Уже готовы 9 из 10 позиций.',
    icon: 'search' as const,
  },
  {
    title: 'Предложение готово',
    description: 'Сформировано предложение по подобранным позициям. Осталась одна позиция.',
    icon: 'package' as const,
  },
  {
    title: 'Счёт выставлен',
    description: 'Документ подготовлен. Его можно скачать в блоке документов ниже.',
    icon: 'receipt' as const,
  },
];

const demoOptions = [
  { value: 0, label: 'Заявка получена' },
  { value: 1, label: 'Подбор товаров' },
  { value: 2, label: 'Предложение готово' },
  { value: 3, label: 'Счёт выставлен' },
  { value: 4, label: 'Оплачено' },
];

const moneyFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const countFormatter = new Intl.NumberFormat('ru-RU');

function formatMoney(kopecks: number | null): string {
  if (kopecks === null) return '—';
  return moneyFormatter.format(kopecks / 100);
}

function formatCount(value: number): string {
  return countFormatter.format(value);
}

function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  const shapes: Record<IconName, ReactNode> = {
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.1 3.1-4.7 7-4.7s6.3 1.6 7 4.7" /></>,
    building: <><path d="M4 21V5.8L12 3l8 2.8V21" /><path d="M8 8h.01M12 8h.01M16 8h.01M8 12h.01M12 12h.01M16 12h.01M10 21v-4h4v4" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    receipt: <><path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z" /><path d="M9 8h6M9 12h6M9 16h3" /></>,
    clipboard: <><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V3h6v2M8.5 10h7M8.5 14h7M8.5 18h4" /></>,
    check: <path d="m5 12 4.5 4.5L19 7" />,
    search: <><circle cx="10.8" cy="10.8" r="6.3" /><path d="m16 16 4.5 4.5" /></>,
    package: <><path d="m12 3 8 4.3v9.4L12 21l-8-4.3V7.3z" /><path d="m4.5 7.5 7.5 4 7.5-4M12 12v8.5M8 5.2l8 4.2" /></>,
    file: <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="19" r="1.7" /><circle cx="18" cy="19" r="1.7" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5h.01" /></>,
    chevron: <path d="m7 10 5 5 5-5" />,
    download: <><path d="M12 3v11m0 0 4-4m-4 4-4-4" /><path d="M4 17v3h16v-3" /></>,
    shield: <><path d="M12 3 19 6v5c0 4.7-2.7 8-7 10-4.3-2-7-5.3-7-10V6z" /><path d="m9 12 2 2 4-4" /></>,
    sparkles: <><path d="m12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
    box: <><path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2z" /><path d="m4.5 7.5 7.5 4 7.5-4M12 11.5V21" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2.5" /><path d="M3 9h18M16 14h2" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4M17 3v4M3 10h18M8 14h2M8 17h2M14 14h2" /></>,
  };

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {shapes[name]}
    </svg>
  );
}

function App() {
  const [selectedStage, setSelectedStage] = useState(1);
  const [showAllDetails, setShowAllDetails] = useState(false);

  const matchedItems = useMemo(
    () => order.items.filter((item) => item.status === 'matched'),
    [],
  );
  const matchedCount = matchedItems.length;
  const isPaid = selectedStage === 4 || order.paymentStatus === 'paid';
  const activeWorkflowIndex = isPaid ? workflow.length : selectedStage;
  const selectedWorkflow = workflow[Math.min(activeWorkflowIndex, workflow.length - 1)];
  const progressPercent = Math.round((matchedCount / order.totalCount) * 100);

  return (
    <div className="app-shell" id="top">
      <div className="topline">
        <div className="container topline-inner">
          <span><Icon name="shield" size={14} /> Надёжные поставки для вашего бизнеса</span>
          <span>Персональный кабинет покупателя <b>·</b> Поддержка: пн–пт, 9:00–18:00</span>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#top" aria-label="Техноснаб — главная">
            <span className="brand-mark"><span /><span /><span /></span>
            <span className="brand-copy">
              <strong>ТЕХНОСНАБ</strong>
              <small>СНАБЖЕНИЕ БЕЗ ЛИШНИХ ХЛОПОТ</small>
            </span>
          </a>

          <nav className="header-nav" aria-label="Основная навигация">
            <a className="nav-link nav-link-active" href="#order">Мои заявки</a>
            <a className="nav-link" href="#items">Товары</a>
            <a className="nav-link" href="#documents">Документы</a>
          </nav>

          <div className="account-chip">
            <span className="account-avatar"><Icon name="user" size={18} /></span>
            <span className="account-name">Учебный покупатель</span>
            <Icon name="chevron" size={15} className="account-chevron" />
          </div>
        </div>
      </header>

      <main className="container page-content">
        <div className="breadcrumbs" aria-label="Хлебные крошки">
          <a href="#top">Главная</a><span>/</span><a href="#order">Мои заявки</a><span>/</span><strong>Заявка № {order.number}</strong>
        </div>

        <section className="order-hero" id="order">
          <div className="hero-main">
            <div className="eyebrow"><span className="eyebrow-pulse" /> ЛИЧНЫЙ КАБИНЕТ</div>
            <div className="hero-title-line">
              <h1>Заявка <span>№ {order.number}</span></h1>
              <span className="hero-open-tag"><Icon name="clipboard" size={14} /> В работе</span>
            </div>
            <p className="page-subtitle">Всё по вашей заявке — товары, стоимость и документы — в одном месте.</p>
            <div className="hero-meta">
              <span><Icon name="calendar" size={15} /> Создана по запросу клиента</span>
              <span className="hero-meta-separator" />
              <span><Icon name="box" size={15} /> {order.totalCount} товарных позиций</span>
            </div>
          </div>
          <div className={`payment-badge ${isPaid ? 'payment-badge-paid' : ''}`}>
            <span className="payment-icon"><Icon name={isPaid ? 'check' : 'wallet'} size={20} /></span>
            <span className="payment-copy">
              <small>СТАТУС ОПЛАТЫ</small>
              <strong>{isPaid ? 'Оплачено' : 'Ожидает оплаты'}</strong>
              <em>{isPaid ? 'Платёж отмечен в демо-режиме' : 'Счёт готов к оплате'}</em>
            </span>
            <span className="payment-status-dot" />
          </div>
        </section>

        <section className="summary-grid" aria-label="Сведения о покупателе и заявке">
          <article className="info-card payer-card">
            <div className="card-heading">
              <div className="section-icon section-icon-blue"><Icon name="building" size={20} /></div>
              <div>
                <h2>Покупатель</h2>
                <p>Реквизиты плательщика</p>
              </div>
              <span className="card-heading-label">ВАШИ ДАННЫЕ</span>
            </div>
            <div className="payer-name">{order.payer.name}</div>
            <div className="payer-details-grid">
              <div className="detail-cell">
                <span>ИНН</span>
                <strong>{order.payer.inn}</strong>
              </div>
              <div className="detail-cell">
                <span>КПП</span>
                <strong>{order.payer.kpp}</strong>
              </div>
              <div className="detail-cell detail-cell-wide">
                <span><Icon name="pin" size={13} /> Адрес</span>
                <strong>{order.payer.address}</strong>
              </div>
              <div className="detail-cell detail-cell-wide">
                <span><Icon name="mail" size={13} /> Электронная почта</span>
                <strong><a href={`mailto:${order.payer.email}`}>{order.payer.email}</a></strong>
              </div>
            </div>
            {order.payer.isFictional && (
              <div className="training-note"><Icon name="info" size={15} /> {order.payer.note}</div>
            )}
          </article>

          <article className="info-card order-facts-card">
            <div className="card-heading">
              <div className="section-icon section-icon-red"><Icon name="receipt" size={20} /></div>
              <div>
                <h2>Детали заявки</h2>
                <p>Ключевая информация</p>
              </div>
              <span className="card-heading-label">СВОДКА</span>
            </div>
            <div className="fact-list">
              <div className="fact-row">
                <span>Номер заявки</span>
                <strong>№ {order.number}</strong>
              </div>
              <div className="fact-row">
                <span>Подобрано позиций</span>
                <strong className="fact-highlight">{matchedCount} из {order.totalCount}</strong>
              </div>
              <div className="mini-progress" aria-label={`Подобрано ${progressPercent}% позиций`}>
                <span style={{ width: `${progressPercent}%` }} />
              </div>
              <div className="fact-row">
                <span>Номер счёта</span>
                <strong className="invoice-number">{order.invoice.number}</strong>
              </div>
              <div className="fact-row">
                <span>Оплата</span>
                <strong className={isPaid ? 'text-success' : 'text-danger'}>{isPaid ? 'Поступила' : 'Не поступила'}</strong>
              </div>
            </div>
            <div className="facts-footnote"><Icon name="info" size={14} /> Обработка заявки и оплата — разные этапы.</div>
          </article>
        </section>

        <section className="panel workflow-panel" aria-labelledby="workflow-title">
          <div className="panel-heading workflow-heading">
            <div>
              <div className="section-kicker">ВСЁ ПОД КОНТРОЛЕМ</div>
              <h2 id="workflow-title">Как продвигается заявка</h2>
              <p>Показываем каждый шаг — от получения запроса до оплаты.</p>
            </div>
            <div className="demo-control">
              <span className="demo-label">ДЕМО: ПОСМОТРЕТЬ ДРУГОЙ СТАТУС</span>
              <div className="demo-tabs" role="group" aria-label="Демонстрация этапа заявки">
                {demoOptions.map((option, index) => (
                  <button
                    className={`demo-tab ${selectedStage === option.value ? 'demo-tab-active' : ''} ${option.value === 4 ? 'demo-tab-paid' : ''}`}
                    type="button"
                    key={option.value}
                    onClick={() => setSelectedStage(option.value)}
                    aria-pressed={selectedStage === option.value}
                    title={option.label}
                  >
                    {index === 0 && <Icon name="clipboard" size={14} />}
                    {index === 1 && <Icon name="search" size={14} />}
                    {index === 2 && <Icon name="package" size={14} />}
                    {index === 3 && <Icon name="receipt" size={14} />}
                    {index === 4 && <Icon name="check" size={14} />}
                    <span>{index === 4 ? 'Оплата' : option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`workflow-current ${isPaid ? 'workflow-current-paid' : ''}`}>
            <div className="current-status-icon"><Icon name={isPaid ? 'check' : selectedWorkflow.icon} size={22} /></div>
            <div className="current-status-copy">
              <span>{isPaid ? 'ДЕМОНСТРАЦИЯ: ПЛАТЁЖ ПОДТВЕРЖДЁН' : 'ТЕКУЩИЙ ЭТАП'}</span>
              <strong>{isPaid ? 'Оплачено — спасибо за заказ!' : selectedWorkflow.title}</strong>
              <p>{isPaid ? 'В демонстрационном сценарии платёж отмечен как поступивший. В рабочем кабинете статус обновляется после подтверждения оплаты.' : selectedWorkflow.description}</p>
            </div>
            <div className="current-status-count">
              <strong>{matchedCount}<i>/{order.totalCount}</i></strong>
              <span>позиций подобрано</span>
            </div>
          </div>

          <div className="stepper" aria-label="Этапы обработки заявки">
            {workflow.map((step, index) => {
              const isComplete = isPaid || index < activeWorkflowIndex;
              const isCurrent = !isPaid && index === activeWorkflowIndex;
              return (
                <div className={`step ${isComplete ? 'step-complete' : ''} ${isCurrent ? 'step-current' : ''}`} key={step.title} aria-current={isCurrent ? 'step' : undefined}>
                  <div className="step-track">
                    <span className="step-marker"><Icon name={isComplete ? 'check' : step.icon} size={17} /></span>
                    {index < workflow.length - 1 && <span className="step-line" />}
                  </div>
                  <div className="step-label">
                    <strong>{step.title}</strong>
                    <span>{isComplete ? 'Завершён' : isCurrent ? 'Вы здесь' : 'Следующий шаг'}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="workflow-bottom-note">
            <span className="note-info-icon"><Icon name="info" size={15} /></span>
            <span>
              {selectedStage === 1
                ? 'Сейчас специалисты уточняют последнюю позицию у поставщиков. Цена и срок отгрузки появятся после подбора.'
                : 'Демо-режим: переключайте этапы, чтобы посмотреть, как будет меняться интерфейс. Данные и стоимость товаров остаются по исходной заявке.'}
            </span>
          </div>
        </section>

        <section className="panel products-panel" id="items" aria-labelledby="items-title">
          <div className="panel-heading products-heading">
            <div>
              <div className="section-kicker">ТОВАРЫ И ПРЕДЛОЖЕНИЕ</div>
              <h2 id="items-title">Состав заявки <span className="count-bubble">{order.totalCount}</span></h2>
              <p>Сравните исходный запрос и подобранные товары поставщиков.</p>
            </div>
            <button
              className="details-toggle"
              type="button"
              onClick={() => setShowAllDetails((visible) => !visible)}
              aria-expanded={showAllDetails}
            >
              <Icon name="receipt" size={15} />
              {showAllDetails ? 'Скрыть артикулы' : 'Показать артикулы'}
            </button>
          </div>

          <div className="table-wrap">
            <table className="products-table">
              <thead>
                <tr>
                  <th className="col-number">№</th>
                  <th className="col-client">Ваш запрос</th>
                  <th className="col-supplier">Предложение поставщика</th>
                  <th className="col-quantity">Кол-во</th>
                  <th className="col-price">Цена</th>
                  <th className="col-total">Сумма</th>
                  <th className="col-eta">Отгрузка</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr className={item.status === 'pending' ? 'pending-row' : ''} key={item.id}>
                    <td className="cell-number">{String(item.id).padStart(2, '0')}</td>
                    <td>
                      <div className="client-product-name">{item.clientName}</div>
                      <span className="client-product-caption">По спецификации клиента</span>
                    </td>
                    <td>
                      {item.status === 'pending' ? (
                        <div className="supplier-product supplier-product-pending">
                          <img className="product-thumb" src={`/products/product-${item.id}.svg`} alt="" loading="lazy" />
                          <div className="supplier-product-copy">
                            <span className="status-tag status-tag-pending"><i /> Ожидает подбора</span>
                            <strong>Поставщик ещё не предложен</strong>
                            <small>Подбираем аналог и уточняем наличие</small>
                          </div>
                        </div>
                      ) : (
                        <div className="supplier-product">
                          <img className="product-thumb" src={`/products/product-${item.id}.svg`} alt="" loading="lazy" />
                          <div className="supplier-product-copy">
                            <span className="status-tag status-tag-matched"><i /> Подобран</span>
                            <strong>{item.supplierName}</strong>
                            {showAllDetails && <small>Артикул: {item.supplierSku}</small>}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="quantity-cell"><strong>{formatCount(item.quantity)}</strong><span>{item.unit}</span></td>
                    <td className="numeric-cell price-cell">{formatMoney(item.unitPriceKopecks)}</td>
                    <td className="numeric-cell total-cell">{formatMoney(item.lineTotalKopecks)}</td>
                    <td className="eta-cell">
                      {item.shippingEta ? <><Icon name="truck" size={14} /><span>{item.shippingEta}</span></> : <span className="eta-pending"><Icon name="clock" size={14} />Уточняется</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-product-list">
            {order.items.map((item) => (
              <article className={`mobile-product-card ${item.status === 'pending' ? 'mobile-product-pending' : ''}`} key={item.id}>
                <div className="mobile-card-topline">
                  <span className="mobile-item-number">ПОЗИЦИЯ {String(item.id).padStart(2, '0')}</span>
                  {item.status === 'matched'
                    ? <span className="status-tag status-tag-matched"><i /> Подобран</span>
                    : <span className="status-tag status-tag-pending"><i /> Ожидает подбора</span>}
                </div>
                <div className="mobile-product-head">
                  <img className="mobile-product-image" src={`/products/product-${item.id}.svg`} alt="" loading="lazy" />
                  <div className="mobile-product-field">
                    <span>Ваш запрос</span>
                    <strong>{item.clientName}</strong>
                  </div>
                </div>
                <div className="mobile-product-field mobile-supplier-field">
                  <span>Предложение поставщика</span>
                  {item.status === 'pending'
                    ? <strong className="mobile-pending-copy">Поставщик ещё не предложен</strong>
                    : <strong>{item.supplierName}</strong>}
                </div>
                {showAllDetails && item.supplierSku && <div className="mobile-sku">Артикул: {item.supplierSku}</div>}
                <div className="mobile-facts-grid">
                  <div><span>Количество</span><strong>{item.quantity} {item.unit}</strong></div>
                  <div><span>Цена за ед.</span><strong>{formatMoney(item.unitPriceKopecks)}</strong></div>
                  <div><span>Сумма</span><strong className="mobile-total-value">{formatMoney(item.lineTotalKopecks)}</strong></div>
                  <div><span>Срок отгрузки</span><strong>{item.shippingEta ?? 'Уточняется'}</strong></div>
                </div>
              </article>
            ))}
          </div>

          <div className="table-legend">
            <span><i className="legend-dot legend-dot-blue" /> Подобран — цена и срок известны</span>
            <span><i className="legend-dot legend-dot-gray" /> Ожидает подбора — расчёт появится позже</span>
          </div>

          <div className="totals-banner">
            <div className="totals-banner-copy">
              <span className="totals-eyebrow"><Icon name="sparkles" size={15} /> ПРЕДВАРИТЕЛЬНАЯ СТОИМОСТЬ</span>
              <strong>Итого по {matchedCount} из {order.totalCount} позиций</strong>
              <p>Сумма рассчитана по товарам, которые уже удалось подобрать.</p>
              <div className="totals-progress"><span style={{ width: `${progressPercent}%` }} /></div>
              <small>{matchedCount} позиций готовы · {order.totalCount - matchedCount} позиция ожидает подбора</small>
            </div>
            <div className="totals-banner-value">
              <span>К ОПЛАТЕ ПО ПОДОБРАННЫМ ПОЗИЦИЯМ</span>
              <strong>{formatMoney(order.totalKopecks)}</strong>
              <em><Icon name="info" size={14} /> Итог может измениться после подбора последней позиции.</em>
            </div>
          </div>
        </section>

        <section className="invoice-section" id="documents">
          <div className="invoice-left">
            <div className="invoice-icon"><Icon name="file" size={27} /></div>
            <div className="invoice-copy">
              <span className="section-kicker">ДОКУМЕНТЫ ПО ЗАЯВКЕ</span>
              <h2>Счёт на оплату</h2>
              <p>№ {order.invoice.number} <i /> PDF-документ <i /> Готов к скачиванию</p>
            </div>
          </div>
          <a className="download-button" href={order.invoice.url} download={`invoice-${order.number}.pdf`}>
            <Icon name="download" size={19} />
            Скачать счёт
            <span className="download-format">PDF</span>
          </a>
        </section>

        {order.invoice.isTraining && (
          <div className="invoice-disclaimer"><Icon name="info" size={15} /> {order.invoice.note} Файл используется только для демонстрации работы кабинета.</div>
        )}

        <footer className="site-footer">
          <div className="footer-brand"><span className="footer-brand-mark">Т</span><strong>ТЕХНОСНАБ</strong></div>
          <span>© Демонстрационный кабинет покупателя</span>
          <span className="footer-note"><Icon name="shield" size={14} /> Все данные на странице учебные</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
