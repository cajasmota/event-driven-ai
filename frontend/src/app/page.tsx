"use client";
import { Card, Row, Col, Typography, List } from "antd";
import Link from "next/link";

const { Title, Paragraph, Text } = Typography;

export default function Home() {
  const links = [
    { href: "/trace", label: "Trace Stream (WebSocket)", desc: "Live Kafka trace and completion events" },
    { href: "/customers", label: "Customers", desc: "Manage CustomerEntity" },
    { href: "/offers", label: "Offers", desc: "Manage OfferCatalogEntity" },
    { href: "/feedback", label: "Feedback", desc: "Ingest and edit FeedbackEntity" },
    { href: "/followups", label: "Follow-ups", desc: "Manage FollowupTaskEntity" },
    { href: "/opportunities", label: "Opportunities", desc: "Manage OpportunityEntity" },
    { href: "/assigned-offers", label: "Assigned Offers", desc: "Manage AssignedOfferEntity" },
  ];

  return (
    <Row gutter={[16, 16]}>
      <Col span={24}>
        <Card>
          <Title level={3}>Event-Driven AI Dashboard</Title>
          <Paragraph>
            This UI visualizes and manages the demo flow:
            <Text strong> Feedback → AI Triage → Action Services → Broadcaster</Text>.
          </Paragraph>
          <Paragraph type="secondary">
            Use the navigation to open CRUD screens or watch live trace messages.
          </Paragraph>
        </Card>
      </Col>
      <Col span={24}>
        <Card title="Quick Links">
          <List
            dataSource={links}
            renderItem={(item) => (
              <List.Item>
                <List.Item.Meta
                  title={<Link href={item.href}>{item.label}</Link>}
                  description={item.desc}
                />
              </List.Item>
            )}
          />
        </Card>
      </Col>
    </Row>
  );
}
