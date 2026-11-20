import type { Metadata } from "next";
import { Anuphan } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { FormA11y } from "@/components/form-a11y";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  variable: "--font-anuphan",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SPM — คลังโครงงาน CS/IT",
  description:
    "คลังโครงงานที่เสร็จแล้วของนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ สืบค้นและดาวน์โหลดเอกสารได้",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-line py-8 text-center text-sm text-muted">
          <p className="font-medium">SPM — คลังโครงงาน CS/IT</p>
          <p className="mt-1">
            ผลงานนักศึกษาวิทยาการคอมพิวเตอร์และเทคโนโลยีสารสนเทศ · สืบค้นและดาวน์โหลดได้ฟรี
          </p>
        </footer>
        <FormA11y />
      </body>
    </html>
  );
}