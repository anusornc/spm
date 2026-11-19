import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { FormA11y } from "@/components/form-a11y";

export const metadata: Metadata = {
  title: "SPM — คลังโครงงาน CS/IT",
  description:
    "คลังโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ สืบค้นและดาวน์โหลดเอกสารได้",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-line py-6 text-center text-sm text-muted">
          SPM — คลังโครงงาน CS/IT · ผลงานนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ
        </footer>
        <FormA11y />
      </body>
    </html>
  );
}