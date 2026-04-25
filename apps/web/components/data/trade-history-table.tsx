"use client";

import { Badge } from "../ui/primitives";
import { DataTable, type DataColumn } from "./data-table";

export interface TradeHistoryRow {
  id: string;
  time: string;
  botName: string;
  symbol: string;
  direction: string;
  contractType: string;
  stake: string;
  currency: string;
  result: string;
  profit: string | null;
  mode: string;
  reason: string;
  status: string;
}

export function TradeHistoryTable({ rows, usingSample = false }: { rows: TradeHistoryRow[]; usingSample?: boolean }) {
  const columns: Array<DataColumn<TradeHistoryRow>> = [
    { key: "time", header: "Time", cell: (row) => new Date(row.time).toLocaleString(), sortValue: (row) => new Date(row.time).getTime() },
    { key: "bot", header: "Bot", cell: (row) => row.botName, sortValue: (row) => row.botName },
    { key: "symbol", header: "Symbol", cell: (row) => row.symbol, sortValue: (row) => row.symbol },
    { key: "direction", header: "Direction", cell: (row) => <Badge variant={row.direction === "CALL" ? "success" : row.direction === "PUT" ? "danger" : "default"}>{row.direction}</Badge> },
    { key: "contractType", header: "Contract", cell: (row) => row.contractType },
    { key: "stake", header: "Stake", cell: (row) => `${row.stake} ${row.currency}` },
    { key: "result", header: "Result", cell: (row) => <Badge variant={row.status === "BLOCKED" ? "warning" : "info"}>{row.result}</Badge> },
    {
      key: "profit",
      header: "P/L",
      align: "right",
      cell: (row) => <span className={Number(row.profit ?? 0) >= 0 ? "text-emerald-200" : "text-red-200"}>{row.profit == null ? "-" : `${Number(row.profit).toFixed(2)} ${row.currency}`}</span>,
      sortValue: (row) => Number(row.profit ?? 0)
    },
    { key: "mode", header: "Mode", cell: (row) => <Badge variant="danger">{row.mode}</Badge> },
    { key: "reason", header: "Reason / Signal", cell: (row) => <span className="text-muted-foreground">{row.reason}</span> }
  ];

  return (
    <div className="grid gap-3">
      {usingSample ? <p className="text-xs text-muted-foreground">Showing sample trade data until worker/API records trades.</p> : null}
      <DataTable columns={columns} rows={rows} emptyTitle="No trades yet" emptyDescription="Trades will appear after dry-run or monitored contract activity is recorded." />
    </div>
  );
}
