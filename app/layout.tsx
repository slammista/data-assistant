import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Data Assistant | Matteo Aslam",
  description: "LLM-powered data analysis assistant. Upload a CSV and ask questions in plain language. Built by Matteo Aslam.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body style={{ margin: 0 }}>{children}</body></html>;
}
