"use client";
import { useState } from "react";
import { Table, Button, Modal, Form, Input, DatePicker, Space, Typography, message, Descriptions } from "antd";
import dayjs from "dayjs";
import { createAssignedOffer, updateAssignedOffer, deleteAssignedOffer } from "../actions";

const { Title } = Typography;

type Props = { initialData: any[], errorMessage?: string };

export default function AssignedOffersClient({ initialData, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [viewing, setViewing] = useState<any | null>(null);
  const [form] = Form.useForm();

  const columns = [
    { title: "Offer", dataIndex: "offerCode", key: "offerCode" },
    { title: "Customer", key: "customer", render: (_: any, r: any) => (r.customerEmail || r.customerId || "-") },
    { title: "Reason", dataIndex: "reason", key: "reason", ellipsis: true },
    { title: "Assigned At", dataIndex: "assignmentDate", key: "assignmentDate" },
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
      offerCode: row.offerCode,
      customerEmail: row.customerEmail,
      customerId: row.customerId,
      reason: row.reason,
      assignmentDate: row.assignmentDate ? dayjs(row.assignmentDate) : undefined,
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteAssignedOffer(fd);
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
      Object.entries(values).forEach(([k, v]) => {
        if (v == null) return;
        if (k === "assignmentDate" && v) {
          // Convert dayjs to ISO string; accept raw string if already provided
          const val = (v as any)?.toISOString
            ? (v as any).toISOString()
            : dayjs.isDayjs(v)
              ? (v as any).toDate().toISOString()
              : String(v);
          fd.set(k, val);
        } else {
          fd.set(k, String(v));
        }
      });
      if (editing) {
        await updateAssignedOffer(fd);
        const updated = { ...editing, ...values };
        setData((prev) => prev.map((r) => (r.id || r._id) === updated.id ? updated : r));
        message.success("Updated");
      } else {
        await createAssignedOffer(fd);
        message.success("Created");
      }
      setOpen(false);
    } catch (e) {
      // handled
    }
  };

  return (
    <>
      <Title level={3}>Assigned Offers</Title>
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Assignment</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Assignment" : "Create Assignment"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          {!editing && <Form.Item label="Correlation Id" name="correlationId" rules={[{ required: true }]}><Input /></Form.Item>}
          <Form.Item label="Feedback Correlation Id" name="feedbackCorrelationId"><Input /></Form.Item>
          <Form.Item label="Offer Code" name="offerCode" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Customer Email" name="customerEmail"><Input /></Form.Item>
          <Form.Item label="Customer Id" name="customerId"><Input /></Form.Item>
          <Form.Item label="Reason" name="reason"><Input /></Form.Item>
          <Form.Item label="Assignment Date" name="assignmentDate"><DatePicker showTime style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!viewing}
        title="Assignment Details"
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
        onCancel={() => setViewing(null)}
      >
        {viewing && (
          <Descriptions size="small" column={1} bordered>
            <Descriptions.Item label="Correlation Id">{viewing.correlationId}</Descriptions.Item>
            <Descriptions.Item label="Feedback Correlation">{viewing.feedbackCorrelationId}</Descriptions.Item>
            <Descriptions.Item label="Offer Code">{viewing.offerCode}</Descriptions.Item>
            <Descriptions.Item label="Customer Email">{viewing.customerEmail}</Descriptions.Item>
            <Descriptions.Item label="Customer Id">{viewing.customerId}</Descriptions.Item>
            <Descriptions.Item label="Reason">{viewing.reason}</Descriptions.Item>
            <Descriptions.Item label="Assigned At">{viewing.assignmentDate}</Descriptions.Item>
            <Descriptions.Item label="ID">{viewing.id || viewing._id}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </>
  );
}
