"use client";
import { useState } from "react";
import { Table, Button, Modal, Form, Input, InputNumber, Space, Typography, message, Alert, Descriptions } from "antd";
import { createOpportunity, updateOpportunity, deleteOpportunity } from "../actions";

const { Title } = Typography;

type Props = { initialData: any[]; errorMessage?: string };

export default function OpportunitiesClient({ initialData, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [viewing, setViewing] = useState<any | null>(null);
  const [form] = Form.useForm();

  const columns = [
    { title: "Customer", key: "customer", render: (_: any, r: any) => (r.customerName || r.customerEmail || r.customerId || "-") },
    { title: "Lead Score", dataIndex: "leadScore", key: "leadScore" },
    { title: "Reason", dataIndex: "reason", key: "reason", ellipsis: true },
    { title: "Notes", dataIndex: "notes", key: "notes", ellipsis: true },
    { title: "Created", dataIndex: "createdAt", key: "createdAt" },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, row: any) => (
        <Space>
          <Button size="small" onClick={() => setViewing(row)}>View</Button>
          <Button size="small" onClick={() => onEdit(row)}>Edit</Button>
          <Button size="small" danger onClick={() => onDelete(row)}>Delete</Button>
        </Space>
      )
    }
  ];

  const onCreate = () => {
    form.resetFields();
    setEditing(null);
    setOpen(true);
  };

  const onEdit = (row: any) => {
    setEditing(row);
    form.setFieldsValue({
      id: row.id || row._id,
      correlationId: row.correlationId,
      feedbackCorrelationId: row.feedbackCorrelationId,
      customerId: row.customerId,
      customerEmail: row.customerEmail,
      customerName: row.customerName,
      leadScore: row.leadScore,
      sourceFeedbackId: row.sourceFeedbackId,
      reason: row.reason,
      notes: row.notes,
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteOpportunity(fd);
      setData((prev) => prev.filter((r) => (r.id || r._id) !== (row.id || row._id)));
      message.success("Deleted");
    } catch (e) {
      message.error("Delete failed");
    }
  };

  const onSubmit = async () => {
    try {
      const values = await form.validateFields();
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => v != null && fd.set(k, String(v)));
      if (editing) {
        await updateOpportunity(fd);
        setData((prev) => prev.map((r) => (r.id || r._id) === values.id ? { ...r, ...values } : r));
        message.success("Updated");
      } else {
        await createOpportunity(fd);
        message.success("Created");
      }
      setOpen(false);
    } catch (e) {
      // handled
    }
  };

  return (
    <>
      <Title level={3}>Opportunities</Title>
      {errorMessage && <Alert type="error" message={errorMessage} showIcon style={{ marginBottom: 12 }} />}
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Opportunity</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Opportunity" : "Create Opportunity"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          {!editing && <Form.Item label="Correlation Id" name="correlationId" rules={[{ required: true }]}><Input /></Form.Item>}
          <Form.Item label="Feedback Correlation Id" name="feedbackCorrelationId"><Input /></Form.Item>
          <Form.Item label="Customer Id" name="customerId"><Input /></Form.Item>
          <Form.Item label="Customer Email" name="customerEmail"><Input /></Form.Item>
          <Form.Item label="Customer Name" name="customerName"><Input /></Form.Item>
          <Form.Item label="Lead Score" name="leadScore"><InputNumber min={0} max={100} style={{ width: "100%" }} /></Form.Item>
          <Form.Item label="Source Feedback Id" name="sourceFeedbackId"><Input /></Form.Item>
          <Form.Item label="Reason" name="reason"><Input /></Form.Item>
          <Form.Item label="Notes" name="notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!viewing}
        title="Opportunity Details"
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
        onCancel={() => setViewing(null)}
      >
        {viewing && (
          <Descriptions size="small" column={1} bordered>
            <Descriptions.Item label="Correlation Id">{viewing.correlationId}</Descriptions.Item>
            <Descriptions.Item label="Feedback Correlation">{viewing.feedbackCorrelationId}</Descriptions.Item>
            <Descriptions.Item label="Customer Id">{viewing.customerId}</Descriptions.Item>
            <Descriptions.Item label="Customer Email">{viewing.customerEmail}</Descriptions.Item>
            <Descriptions.Item label="Customer Name">{viewing.customerName}</Descriptions.Item>
            <Descriptions.Item label="Lead Score">{viewing.leadScore}</Descriptions.Item>
            <Descriptions.Item label="Source Feedback Id">{viewing.sourceFeedbackId}</Descriptions.Item>
            <Descriptions.Item label="Reason">{viewing.reason}</Descriptions.Item>
            <Descriptions.Item label="Notes">{viewing.notes}</Descriptions.Item>
            <Descriptions.Item label="Created">{viewing.createdAt}</Descriptions.Item>
            <Descriptions.Item label="ID">{viewing.id || viewing._id}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </>
  );
}
