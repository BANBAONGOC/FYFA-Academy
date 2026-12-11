import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Send } from 'lucide-react';
import parentApi from '../../api/parentApi';
import { FEEDBACK_CATEGORY, FEEDBACK_STATUS } from '../../api/feedbackApi';
import { getErrorMessage } from '../../utils/errors';
import { formatDate } from '../../utils/formatters';

const EMPTY = { category: 'CENTER', subject: '', content: '' };
const inputCls = 'w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

/** Phụ huynh gửi phản ánh và xem phản hồi của trung tâm (trước đây nằm ở trang phụ huynh riêng) */
export default function FeedbackSection() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null); // { type, text }
  const [mine, setMine] = useState([]);

  const loadMine = () => parentApi.myFeedback().then(setMine).catch(() => {});
  useEffect(() => { loadMine(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.content.trim()) {
      setNotice({ type: 'error', text: 'Vui lòng nhập tiêu đề và nội dung' });
      return;
    }
    setSending(true);
    setNotice(null);
    try {
      await parentApi.sendFeedback({ ...form, subject: form.subject.trim(), content: form.content.trim() });
      setForm(EMPTY);
      setNotice({ type: 'success', text: 'Đã gửi phản ánh. Trung tâm sẽ phản hồi sớm nhất.' });
      loadMine();
    } catch (err) {
      setNotice({ type: 'error', text: getErrorMessage(err, 'Gửi thất bại') });
    } finally {
      setSending(false);
    }
  };

  return (
    <section id="phan-anh" className="scroll-mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <form onSubmit={submit} className="h-fit rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-5 w-5 text-brand-500" />
          <h2 className="text-lg font-semibold text-zinc-900">Gửi phản ánh</h2>
        </div>
        <p className="mt-1 text-sm text-zinc-500">Mọi góp ý giúp trung tâm phục vụ các con tốt hơn.</p>
        {notice && <div className={`mt-4 rounded-lg px-3 py-2 text-sm ${notice.type === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{notice.text}</div>}
        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">Vấn đề liên quan</span>
          <select className={inputCls} value={form.category} onChange={set('category')}>
            {Object.entries(FEEDBACK_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">Tiêu đề *</span>
          <input className={inputCls} maxLength={150} value={form.subject} onChange={set('subject')} placeholder="Tóm tắt ngắn gọn" />
        </label>
        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-zinc-700">Nội dung *</span>
          <textarea rows={5} maxLength={2000} className={inputCls} value={form.content} onChange={set('content')} placeholder="Mô tả chi tiết vấn đề..." />
          <span className="mt-1 block text-right text-xs text-zinc-400">{form.content.length}/2000</span>
        </label>
        <button type="submit" disabled={sending} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60">
          <Send className="h-4 w-4" /> {sending ? 'Đang gửi...' : 'Gửi phản ánh'}
        </button>
      </form>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900">Phản ánh đã gửi {mine.length > 0 && <span className="text-sm font-normal text-zinc-500">({mine.length})</span>}</h2>
        {mine.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white py-10 text-center text-sm text-zinc-500">Bạn chưa gửi phản ánh nào.</p>
        ) : (
          <ul className="space-y-3">
            {mine.map((f) => {
              const st = FEEDBACK_STATUS[f.status] || FEEDBACK_STATUS.NEW;
              return (
                <li key={f.id} className="rounded-xl border border-zinc-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium text-zinc-800">{f.subject}</p>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${st.cls}`}>{st.label}</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">{FEEDBACK_CATEGORY[f.category]} · {formatDate(f.createdAt)}</p>
                  <p className="mt-2 whitespace-pre-line text-sm text-zinc-700">{f.content}</p>
                  {f.response && (
                    <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                      <p className="flex items-center gap-1 text-xs font-medium"><CheckCircle2 className="h-3.5 w-3.5" /> Trung tâm phản hồi</p>
                      <p className="mt-1 whitespace-pre-line">{f.response}</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
