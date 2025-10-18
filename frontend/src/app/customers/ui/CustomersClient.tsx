"use client";
import { useState } from "react";
import { Table, Button, Modal, Form, Input, InputNumber, Space, Typography, message, Alert } from "antd";
import { createCustomer, updateCustomer, deleteCustomer } from "../actions";

const { Title } = Typography;

type Props = { initialData: any[]; errorMessage?: string };

export default function CustomersClient({ initialData, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form] = Form.useForm();

  const columns = [
    { title: "id", dataIndex: "id", key: "id", render: (_: any, r: any) => r.id || r._id },
    { title: "email", dataIndex: "email", key: "email" },
    { title: "name", dataIndex: "name", key: "name" },
    { title: "status", dataIndex: "status", key: "status" },
    { title: "lifetimeValue", dataIndex: "lifetimeValue", key: "lifetimeValue" },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, row: any) => (
        <Space>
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
      email: row.email,
      name: row.name,
      status: row.status,
      lifetimeValue: row.lifetimeValue,
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteCustomer(fd);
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
        await updateCustomer(fd);
        setData((prev) => prev.map((r) => (r.id || r._id) === values.id ? { ...r, ...values } : r));
        message.success("Updated");
      } else {
        await createCustomer(fd);
        message.success("Created");
      }
      setOpen(false);
    } catch (e) {
      // validation or action error already shown
    }
  };

  return (
    <>
      <Title level={3}>Customers</Title>
      {errorMessage && <Alert type="error" message={errorMessage} showIcon style={{ marginBottom: 12 }} />}
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Customer</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Customer" : "Create Customer"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          {!editing && <Form.Item label="Correlation Id" name="correlationId"><Input /></Form.Item>}
          <Form.Item label="Email" name="email" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Name" name="name" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Status" name="status" initialValue="ACTIVE"><Input /></Form.Item>
          <Form.Item label="Lifetime Value" name="lifetimeValue"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
