import React from 'react';
import { Gift, Info, Shirt, Ticket } from 'lucide-react';
import { EditBtn } from './EditContext.jsx';

const PLANS = ['feePlanA', 'feePlanB', 'feePlanC', 'feePlanD', 'feePlanE'];
const PERKS = [['feePerkTrial', Ticket], ['feePerkKit', Shirt], ['feePerkFriend', Gift]];

/** Học phí và ưu đãi. Mỗi gói là một dòng chữ "Tên gói | Giá | Ghi chú" để Admin sửa nhanh. */
export default function Fees({ texts }) {
  return (
    <section id="hoc-phi" className="fy-fees">
      <div className="fy-head">
        <h2>{texts.feeTitle}</h2>
        <div className="fy-tools">
          <EditBtn label="Sửa học phí" action={{ type: 'texts', title: 'Sửa học phí', note: 'Mỗi gói viết theo mẫu: Tên gói | Giá | Ghi chú. Để trống ô nào thì ô đó quay về nội dung gốc.', keys: ['feeTitle', 'feeMonth', ...PLANS] }} />
          <EditBtn label="Sửa ưu đãi, quy định" action={{ type: 'texts', title: 'Sửa ưu đãi và quy định', keys: [...PERKS.map(([key]) => key), 'feeRule'] }} />
        </div>
      </div>
      <div className="fy-fees-body">
        <div className="fy-fees-main">
          <p>Học phí một tháng</p>
          <strong>{texts.feeMonth}</strong>
          <ul>{PERKS.map(([key, Icon]) => <li key={key}><Icon aria-hidden="true" />{texts[key]}</li>)}</ul>
        </div>
        <div>
          <ul className="fy-plans">
            {PLANS.map((key) => {
              const [name, price, note] = texts[key].split('|').map((x) => x.trim());
              return <li key={key}><p><b>{name}</b>{note}</p><strong>{price}</strong></li>;
            })}
          </ul>
          <p className="fy-fees-rule"><Info aria-hidden="true" />{texts.feeRule}</p>
        </div>
      </div>
    </section>
  );
}
