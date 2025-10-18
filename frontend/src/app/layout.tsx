import type { Metadata } from "next";
import "./globals.css";
import "antd/dist/reset.css";
import "./tailwind.generated.css";
import Shell from "./shell";
import WsMount from "./WsMount";

export const metadata: Metadata = {
  title: "Event-Driven AI Demo",
  description: "Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <WsMount />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
