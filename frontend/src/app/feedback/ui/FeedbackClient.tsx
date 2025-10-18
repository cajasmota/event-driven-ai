"use client";
import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, message, Modal, Rate, Select, Space, Table, Typography } from "antd";
import { createFeedback, deleteFeedback, listFeedback as saListFeedback, updateFeedback } from "../actions";
import { listCustomers as saListCustomers } from "../../customers/actions";

const { Title } = Typography;

type Props = {
  initialData: any[];
  initialCustomers?: { label: string; value: string }[];
  errorMessage?: string;
};

const resolveCustomerName = (id: any, customers: { label: string; value: string }[]): string => {
  const key = String(id ?? "");
  const found = customers.find(c => String(c.value) === key);
  return found?.label || key;
};

export default function FeedbackClient({ initialData, initialCustomers, errorMessage }: Props) {
  const [data, setData] = useState<any[]>(initialData || []);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState<{ label: string; value: string }[]>(initialCustomers || []);

  useEffect(() => {
    const load = async () => {
      try {
        const items = await saListCustomers();
        const opts = (Array.isArray(items) ? items : []).map((c: any) => ({
          label: c.name || String(c.id || c._id),
          value: String(c.id || c._id),
        }));
        setCustomers(opts);
      } catch (e) {
        message.error('failed to load customers');
        // eslint-disable-next-line no-console
        console.error("failed to load customers", e);
      }
    };
    if (open) load();
  }, [open]);

  useEffect(() => {
    const refetch = async () => {
      try {
        const items = await saListFeedback();
        setData(Array.isArray(items) ? items : []);
      } catch (e) {
        message.error('failed to refetch feedback');
      }
    };
    refetch();
  }, []);

  const onCreate = () => {
    form.resetFields();
    setEditing(null);
    setOpen(true);
  };

  const columns = [
    { title: "correlationId", dataIndex: "correlationId", key: "correlationId", render: (v: any) => String(v ?? "").slice(0, 8) },
    { title: "customer", dataIndex: "customerId", key: "customerId", render: (v: any) => resolveCustomerName(v, customers) },
    { title: "product", dataIndex: "product", key: "product" },
    { title: "rating", dataIndex: "rating", key: "rating" },
    { title: "comment", dataIndex: "comment", key: "comment" },
    { title: "timestamp", dataIndex: "timestamp", key: "timestamp" },
    { title: "isSpam", dataIndex: "isSpam", key: "isSpam", render: (v: any) => String(v) },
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

  const onEdit = (row: any) => {
    setEditing(row);
    form.setFieldsValue({
      id: row.id || row._id,
      customerId: row.customerId,
      product: row.product,
      rating: row.rating,
      comment: row.comment,
      // timestamp and correlationId are not editable in the form
    });
    setOpen(true);
  };

  const onDelete = async (row: any) => {
    try {
      const fd = new FormData();
      fd.set("id", row.id || row._id);
      await deleteFeedback(fd);
      // small delay to avoid race conditions with eventual consistency
      await new Promise(r => setTimeout(r, 100));
      await (async () => {
        try {
          const items = await saListFeedback();
          setData(Array.isArray(items) ? items : []);
        } catch {
          message.error("failed to refetch feedback");
        }
      })();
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
        fd.set(k, String(v));
      });
      // Add auto fields when creating
      if (!editing) {
        const correlationId = (globalThis.crypto && "randomUUID" in globalThis.crypto)
          ? (globalThis.crypto as any).randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
        fd.set("correlationId", correlationId);
        fd.set("timestamp", new Date().toISOString());
      }
      if (editing) {
        await updateFeedback(fd);
      } else {
        await createFeedback(fd);
      }
      // small delay then refresh table
      await new Promise(r => setTimeout(r, 100));
      try {
        const items = await saListFeedback();
        setData(Array.isArray(items) ? items : []);
      } catch {
        message.error("failed to refetch feedback");
      }
      message.success(editing ? "Updated" : "Created");
      setOpen(false);
    } catch (e) {
      // handled
      message.error("Save failed");
    }
  };

  return (
    <>
      <Title level={3}>Feedback</Title>
      {errorMessage && <Alert type="error" message={errorMessage} showIcon style={{ marginBottom: 12 }} />}
      <Button type="primary" onClick={onCreate} style={{ marginBottom: 12 }}>New Feedback</Button>
      <Table rowKey={(r) => r.id || r._id} columns={columns as any} dataSource={data} pagination={{ pageSize: 10 }} />

      <Modal
        open={open}
        title={editing ? "Edit Feedback" : "Create Feedback"}
        onCancel={() => setOpen(false)}
        onOk={onSubmit}
        okText={editing ? "Save" : "Create"}
      >
        <Form layout="vertical" form={form}>
          {editing && <Form.Item name="id" hidden><Input /></Form.Item>}
          <Form.Item label="Customer" name="customerId" rules={[{ required: true, message: "Select a customer" }]}>
            <Select
              showSearch
              placeholder="Select customer"
              options={customers}
              filterOption={(input, option) => (option?.label as string)?.toLowerCase().includes(input.toLowerCase())}
            />
          </Form.Item>
          <Form.Item label="Product" name="product"><Input /></Form.Item>
          <Form.Item label="Rating" name="rating" rules={[{ required: true, message: "Select a rating" }]}>
            <Rate allowClear={false} count={5} />
          </Form.Item>
          <Form.Item label="Comment" name="comment"><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}
