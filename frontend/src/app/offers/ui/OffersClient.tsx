"use client";
import { useState } from "react";
import { Table, Button, Modal, Form, Input, InputNumber, Space, Typography, message, Alert } from "antd";
import { createOffer, updateOffer, deleteOffer } from "../actions";

const { Title } = Typography;

type Props = { initialData: any[]; errorMessage?: string };

export default function OffersClient({ initialData, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form] = Form.useForm();

  const columns = [
    { title: "id", dataIndex: "id", key: "id", render: (_: any, r: any) => r.id || r._id },
    { title: "offerCode", dataIndex: "offerCode", key: "offerCode" },
    { title: "description", dataIndex: "description", key: "description" },
    { title: "value", dataIndex: "value", key: "value" },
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
      offerCode: row.offerCode,
      description: row.description,
      value: row.value,
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteOffer(fd);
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
        await updateOffer(fd);
        setData((prev) => prev.map((r) => (r.id || r._id) === values.id ? { ...r, ...values } : r));
        message.success("Updated");
      } else {
        await createOffer(fd);
        message.success("Created");
      }
      setOpen(false);
    } catch (e) {
      // handled
    }
  };

  return (
    <>
      <Title level={3}>Offers</Title>
      {errorMessage && <Alert type="error" message={errorMessage} showIcon style={{ marginBottom: 12 }} />}
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Offer</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Offer" : "Create Offer"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          {!editing && <Form.Item label="Correlation Id" name="correlationId"><Input /></Form.Item>}
          <Form.Item label="Offer Code" name="offerCode" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item label="Description" name="description"><Input /></Form.Item>
          <Form.Item label="Value" name="value"><InputNumber min={0} style={{ width: "100%" }} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
