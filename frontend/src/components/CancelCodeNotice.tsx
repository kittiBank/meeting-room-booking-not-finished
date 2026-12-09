import { useState } from 'react';

interface CancelCodeNoticeProps {
  cancelCode: string;
  /** e.g. "Room A · 09:00 – 10:00" */
  summary?: string;
  onDismiss: () => void;
}

export function CancelCodeNotice({
  cancelCode,
  summary,
  onDismiss,
}: CancelCodeNoticeProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cancelCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="notice" aria-labelledby="notice-title">
      <h3 id="notice-title">จองสำเร็จ</h3>
      {summary && <p className="notice-summary">{summary}</p>}
      <p className="notice-label">รหัสยกเลิกการจอง</p>
      <div className="code-row">
        <code className="cancel-code">{cancelCode}</code>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void copy()}
        >
          {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
        </button>
      </div>
      <p className="notice-warning">
        รหัสนี้แสดงเพียงครั้งเดียว กรุณาบันทึกไว้ — ต้องใช้เมื่อต้องการยกเลิกการจอง
      </p>
      <button type="button" className="btn btn-link" onClick={onDismiss}>
        บันทึกรหัสแล้ว ปิดข้อความนี้
      </button>
    </section>
  );
}
