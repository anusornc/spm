import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SPM — คลังโครงงาน CS/IT",
  description:
    "คลังโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ สืบค้นและดาวน์โหลดเอกสารได้",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}