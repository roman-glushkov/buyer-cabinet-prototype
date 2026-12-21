import { useEffect, useState } from "react";
import type { Order } from "./types";
import { Layout, type Route } from "./components/Layout";
import { OrderPage } from "./pages/OrderPage";
import { ItemsPage } from "./pages/ItemsPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { buildOrder, getOrderStats } from "./lib/order";

const ROUTES: Route[] = ["order", "items", "documents"];

function parseHash(): Route {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : "order";
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (next: Route) => {
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const order: Order = buildOrder();
  const { matchedCount, progressPercent, isPaid } = getOrderStats(order);

  return (
    <Layout route={route} onNavigate={navigate}>
      {route === "order" && (
        <OrderPage
          order={order}
          matchedCount={matchedCount}
          progressPercent={progressPercent}
          isPaid={isPaid}
        />
      )}
      {route === "items" && (
        <ItemsPage
          order={order}
          matchedCount={matchedCount}
          progressPercent={progressPercent}
        />
      )}
      {route === "documents" && <DocumentsPage order={order} />}
    </Layout>
  );
}
