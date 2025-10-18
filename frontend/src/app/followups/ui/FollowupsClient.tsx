"use client";
import { useState } from "react";
import { Table, Button, Modal, Form, Input, Select, Space, Typography, message, Alert, Descriptions } from "antd";
import { createFollowup, updateFollowup, deleteFollowup } from "../actions";

const { Title, TextArea } = Typography as any;

type Props = { initialData: any[]; errorMessage?: string };

export default function FollowupsClient({ initialData, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [viewing, setViewing] = useState<any | null>(null);
  const [form] = Form.useForm();

  const columns = [
    { title: "Customer", key: "customer", render: (_: any, r: any) => (r.customerName || r.customerEmail || r.customerId || "-") },
    { title: "Assigned To", dataIndex: "assignedTo", key: "assignedTo" },
    { title: "Priority", dataIndex: "priority", key: "priority" },
    { title: "Notes", dataIndex: "notes", key: "notes", ellipsis: true },
    { title: "Created", dataIndex: "creationTimestamp", key: "creationTimestamp" },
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
      assignedTo: row.assignedTo,
      priority: row.priority,
      notes: row.notes,
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteFollowup(fd);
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
        await updateFollowup(fd);
        setData((prev) => prev.map((r) => (r.id || r._id) === values.id ? { ...r, ...values } : r));
        message.success("Updated");
      } else {
        await createFollowup(fd);
        message.success("Created");
      }
      setOpen(false);
    } catch (e) {
      // handled
    }
  };

  return (
    <>
      <Title level={3}>Follow-ups</Title>
      {errorMessage && <Alert type="error" message={errorMessage} showIcon style={{ marginBottom: 12 }} />}
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Follow-up</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Follow-up" : "Create Follow-up"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          {!editing && <Form.Item label="Correlation Id" name="correlationId" rules={[{ required: true }]}><Input /></Form.Item>}
          <Form.Item label="Customer Id" name="customerId"><Input /></Form.Item>
          <Form.Item label="Customer Email" name="customerEmail"><Input /></Form.Item>
          <Form.Item label="Customer Name" name="customerName"><Input /></Form.Item>
          <Form.Item label="Assigned To" name="assignedTo"><Input /></Form.Item>
          <Form.Item label="Priority" name="priority" initialValue="P3">
            <Select
              options={[{value:"P1",label:"P1"},{value:"P2",label:"P2"},{value:"P3",label:"P3"},{value:"P4",label:"P4"}]}
            />
          </Form.Item>
          <Form.Item label="Notes" name="notes"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!viewing}
        title="Follow-up Details"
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
            <Descriptions.Item label="Assigned To">{viewing.assignedTo}</Descriptions.Item>
            <Descriptions.Item label="Priority">{viewing.priority}</Descriptions.Item>
            <Descriptions.Item label="Notes">{viewing.notes}</Descriptions.Item>
            <Descriptions.Item label="Created">{viewing.creationTimestamp}</Descriptions.Item>
            <Descriptions.Item label="ID">{viewing.id || viewing._id}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </>
  );
}
