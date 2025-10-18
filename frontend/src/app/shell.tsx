"use client";
import { Layout, Menu, type MenuProps } from "antd";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const keyFromPath = (path: string): string => {
    if (path === "/") return "dashboard";
    return path.replace(/^\//, "").replace(/\/.*/, "");
  };

  const items: MenuProps["items"] = [
    { key: "dashboard", label: <Link href="/">Dashboard</Link> },
    { key: "trace", label: <Link href="/trace">Trace</Link> },
    { key: "trace-v2", label: <Link href="/trace-v2">Trace v2 (OTEL)</Link> },
    { key: "customers", label: <Link href="/customers">Customers</Link> },
    { key: "offers", label: <Link href="/offers">Offers</Link> },
    { key: "feedback", label: <Link href="/feedback">Feedback</Link> },
    { key: "followups", label: <Link href="/followups">Follow-ups</Link> },
    { key: "opportunities", label: <Link href="/opportunities">Opportunities</Link> },
    { key: "assigned", label: <Link href="/assigned-offers">Assigned Offers</Link> },
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Layout.Sider theme="light" width={240} style={{ borderRight: "1px solid #f0f0f0" }}>
        <div style={{ padding: 16, fontWeight: 600 }}>Event-Driven AI</div>
        <Menu mode="inline" items={items} selectedKeys={[keyFromPath(pathname || "/")]}/>
      </Layout.Sider>
      <Layout.Content style={{ padding: 24 }}>{children}</Layout.Content>
    </Layout>
  );
}
