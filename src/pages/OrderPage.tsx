import type { Order } from "../types";
import { Icon } from "../components/Icon";
import { PaymentBadge } from "../components/PaymentBadge";
import { CURRENT_STAGE, workflow } from "../lib/order";

export function OrderPage({
  order,
  matchedCount,
  progressPercent,
  isPaid,
}: {
  order: Order;
  matchedCount: number;
  progressPercent: number;
  isPaid: boolean;
}) {
  const currentWorkflow = workflow[CURRENT_STAGE];

  return (
    <>
      <div className="breadcrumbs" aria-label="Хлебные крошки">
        <a href="#/order">Главная</a>
        <span>/</span>
        <strong>Мои заявки</strong>
      </div>

      <section className="order-hero" id="order">
        <div className="hero-main">
          <div className="eyebrow">
            <span className="eyebrow-pulse" /> ЛИЧНЫЙ КАБИНЕТ
          </div>
          <div className="hero-title-line">
            <h1>
              Заявка <span>№ {order.number}</span>
            </h1>
            <span className="hero-open-tag">
              <Icon name="clipboard" size={14} /> В работе
            </span>
          </div>
          <p className="page-subtitle">
            Всё по вашей заявке — товары, стоимость и документы — в одном месте.
          </p>
          <div className="hero-meta">
            <span>
              <Icon name="calendar" size={15} /> Создана по запросу клиента
            </span>
            <span className="hero-meta-separator" />
            <span>
              <Icon name="box" size={15} /> {order.totalCount} товарных позиций
            </span>
          </div>
        </div>
        <PaymentBadge isPaid={isPaid} />
      </section>

      <section
        className="summary-grid"
        aria-label="Сведения о покупателе и заявке"
      >
        <article className="info-card payer-card">
          <div className="card-heading">
            <div className="section-icon section-icon-blue">
              <Icon name="building" size={20} />
            </div>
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
              <span>
                <Icon name="pin" size={13} /> Адрес
              </span>
              <strong>{order.payer.address}</strong>
            </div>
            <div className="detail-cell detail-cell-wide">
              <span>
                <Icon name="mail" size={13} /> Электронная почта
              </span>
              <strong>
                <a href={`mailto:${order.payer.email}`}>{order.payer.email}</a>
              </strong>
            </div>
          </div>
        </article>

        <article className="info-card order-facts-card">
          <div className="card-heading">
            <div className="section-icon section-icon-red">
              <Icon name="receipt" size={20} />
            </div>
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
              <strong className="fact-highlight">
                {matchedCount} из {order.totalCount}
              </strong>
            </div>
            <div
              className="mini-progress"
              aria-label={`Подобрано ${progressPercent}% позиций`}
            >
              <span style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="fact-row">
              <span>Номер счёта</span>
              <strong className="invoice-number">{order.invoice.number}</strong>
            </div>
            <div className="fact-row">
              <span>Оплата</span>
              <strong className={isPaid ? "text-success" : "text-danger"}>
                {isPaid ? "Поступила" : "Не поступила"}
              </strong>
            </div>
          </div>
          <div className="facts-footnote">
            <Icon name="info" size={14} /> Обработка заявки и оплата — разные
            этапы.
          </div>
        </article>
      </section>

      <section
        className="panel workflow-panel"
        aria-labelledby="workflow-title"
      >
        <div className="panel-heading workflow-heading">
          <div>
            <div className="section-kicker">ВСЁ ПОД КОНТРОЛЕМ</div>
            <h2 id="workflow-title">Как продвигается заявка</h2>
            <p>
              Показываем каждый шаг — от получения запроса до выставления счёта.
            </p>
          </div>
        </div>

        <div
          className={`workflow-current ${
            isPaid ? "workflow-current-paid" : ""
          }`}
        >
          <div className="current-status-icon">
            <Icon name={isPaid ? "check" : currentWorkflow.icon} size={22} />
          </div>
          <div className="current-status-copy">
            <span>ТЕКУЩИЙ ЭТАП</span>
            <strong>
              {isPaid ? "Оплачено — спасибо за заказ!" : currentWorkflow.title}
            </strong>
            <p>
              {isPaid
                ? "Платёж по заявке поступил. Спасибо за заказ!"
                : currentWorkflow.description}
            </p>
          </div>
          <div className="current-status-count">
            <strong>
              {matchedCount}
              <i>/{order.totalCount}</i>
            </strong>
            <span>позиций подобрано</span>
          </div>
        </div>

        <div className="stepper" aria-label="Этапы обработки заявки">
          {workflow.map((step, index) => {
            const isComplete = isPaid || index < CURRENT_STAGE;
            const isCurrent = !isPaid && index === CURRENT_STAGE;
            return (
              <div
                className={`step ${isComplete ? "step-complete" : ""} ${
                  isCurrent ? "step-current" : ""
                }`}
                key={step.title}
                aria-current={isCurrent ? "step" : undefined}
              >
                <div className="step-track">
                  <span className="step-marker">
                    <Icon name={isComplete ? "check" : step.icon} size={17} />
                  </span>
                  {index < workflow.length - 1 && (
                    <span className="step-line" />
                  )}
                </div>
                <div className="step-label">
                  <strong>{step.title}</strong>
                  <span>
                    {isComplete
                      ? "Завершён"
                      : isCurrent
                      ? "Вы здесь"
                      : "Следующий шаг"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="workflow-bottom-note">
          <span className="note-info-icon">
            <Icon name="info" size={15} />
          </span>
          <span>
            Сейчас специалисты уточняют последнюю позицию у поставщиков. Цена и
            срок отгрузки появятся после подбора.
          </span>
        </div>
      </section>
    </>
  );
}
