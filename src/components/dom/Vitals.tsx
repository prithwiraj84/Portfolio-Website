"use client";
import { useReportWebVitals } from "next/web-vitals";

/** Core Web Vitals: console in development, beacon in production when an endpoint is configured. */
const report: Parameters<typeof useReportWebVitals>[0] = (m) => {
  const url = process.env.NEXT_PUBLIC_VITALS_ENDPOINT;
  if (url) navigator.sendBeacon(url, JSON.stringify({ name: m.name, value: m.value, rating: m.rating, id: m.id }));
  else if (process.env.NODE_ENV === "development") console.info(`[vitals] ${m.name} ${Math.round(m.value * 1000) / 1000} ${m.rating}`);
};
export function Vitals() {
  useReportWebVitals(report);
  return null;
}
