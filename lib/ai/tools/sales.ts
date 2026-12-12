import { getSales } from "@/lib/orders/repository";
import type { AiTool } from "./types";
import { NO_ARGS } from "./types";

/** Revenue, order counts and the last seven days. */
export const salesSummary: AiTool = {
  name: "sales_summary",
  description:
    "Revenue and order numbers: today, the last 7 days, the average order and how many orders wait for the owner. Use it for questions about sales, income or how the store is doing.",
  step: "Adding up your sales",
  parameters: NO_ARGS,
  card: (output) => ({
    type: "sales",
    symbol: output.currency,
    today: output.today,
    week: { revenue: output.last7Days.revenue, orders: output.last7Days.orders, average: output.last7Days.averageOrder },
    waiting: output.waitingForOwner,
    days: output.perDay.map((d: { day: string; revenue: number }) => ({ label: d.day, revenue: d.revenue })),
  }),
  async run({ tenantId }) {
    const sales = await getSales(tenantId);
    return {
      currency: sales.symbol,
      today: sales.today,
      last7Days: { revenue: sales.revenue, orders: sales.orderCount, averageOrder: sales.average },
      perDay: sales.days.map((day) => ({ day: day.label, revenue: day.revenue, orders: day.orders })),
      waitingForOwner: sales.waiting,
      note: "Cancelled orders are not counted as sales.",
    };
  },
};
