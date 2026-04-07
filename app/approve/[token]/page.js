'use client';
import { useState, useEffect } from 'react';

export default function ApprovePage({ params }) {
  const { token } = params;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [mode, setMode] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch(`/api/approve/${token}`).then(r => r.json()).then(d => {
      setData(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [token]);

  async function handleSubmit(action) {
    await fetch(`/api/approve/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, comment }),
    });
    setSubmitted(true);
  }

  if (loading) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#fafaf9',fontFamily:"'Segoe UI',system-ui,sans-serif" }}>
      <p style={{ color:'#78716c',fontSize:16 }}>Загрузка...</p>
    </div>
  );

  if (!data || data.error) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#fafaf9',fontFamily:"'Segoe UI',system-ui,sans-serif" }}>
      <div style={{ textAlign:'center',padding:40 }}>
        <div style={{ fontSize:48,marginBottom:16 }}>🔗</div>
        <h1 style={{ fontSize:20,fontWeight:700,color:'#1c1917',marginBottom:8 }}>Ссылка недействительна</h1>
        <p style={{ color:'#78716c',fontSize:14 }}>Эта ссылка согласования не найдена или уже была использована.</p>
      </div>
    </div>
  );

  const { client, stage, settings } = data;

  if (submitted) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'#fafaf9',fontFamily:"'Segoe UI',system-ui,sans-serif" }}>
      <div style={{ textAlign:'center',padding:40,maxWidth:500 }}>
        <div style={{ fontSize:48,marginBottom:16 }}>{mode === 'approve' ? '✅' : '↺'}</div>
        <h1 style={{ fontSize:22,fontWeight:700,color:'#1c1917',marginBottom:8 }}>
          {mode === 'approve' ? 'Спасибо! Этап утверждён.' : 'Ваши комментарии отправлены дизайнеру.'}
        </h1>
        <p style={{ color:'#78716c',fontSize:14 }}>Можете закрыть эту страницу.</p>
      </div>
    </div>
  );

  const studioName = settings?.studioName || 'DINA EZER';
  const logoUrl = settings?.logoUrl;

  return (
    <div style={{ minHeight:'100vh',background:'#fafaf9',fontFamily:"'Segoe UI',system-ui,sans-serif" }}>
      {/* Studio header */}
      <div style={{ background:'#1a1a1a',padding:'16px 24px',display:'flex',alignItems:'center',gap:14 }}>
        {logoUrl ? (
          <img src={logoUrl} style={{ height:32,objectFit:'contain' }} alt="" />
        ) : (
          <div style={{ width:32,height:32,borderRadius:8,background:'linear-gradient(135deg,#8B6914,#6B5010)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:800,color:'#fff',letterSpacing:1 }}>DE</div>
        )}
        <div>
          <div style={{ fontFamily:'Georgia,serif',fontSize:13,fontWeight:700,color:'#C4A035',letterSpacing:'2px',textTransform:'uppercase' }}>{studioName}</div>
          <div style={{ fontSize:9,color:'#888',letterSpacing:'1px',textTransform:'uppercase' }}>{settings?.studioSubtitle || 'Interior Design Bureau'}</div>
        </div>
      </div>

      {/* Stage info */}
      <div style={{ background:'linear-gradient(135deg,#fffbeb,#fef3c7)',padding:'24px 28px',borderBottom:'1px solid #e7e5e4' }}>
        <div style={{ fontSize:11,fontWeight:600,color:'#92400e',textTransform:'uppercase',letterSpacing:'.5px',marginBottom:6 }}>Согласование этапа проекта</div>
        <div style={{ fontSize:22,fontWeight:800,color:'#1c1917',marginBottom:4 }}>{stage.icon} {stage.name}</div>
        <div style={{ fontSize:13,color:'#78716c' }}>Договор №{client.contractNumber} · {client.address}</div>
      </div>

      <div style={{ maxWidth:640,margin:'0 auto',padding:'24px 28px' }}>
        {/* Status */}
        <div style={{ padding:'14px 18px',borderRadius:12,marginBottom:20,background:stage.status==='approved'?'#f0fdf4':stage.status==='revision'?'#fff7ed':'#f5f3ff',border:`1px solid ${stage.status==='approved'?'#bbf7d0':stage.status==='revision'?'#fed7aa':'#ddd6fe'}` }}>
          <div style={{ fontSize:14,fontWeight:700,color:stage.status==='approved'?'#166534':stage.status==='revision'?'#9a3412':'#5b21b6' }}>
            {stage.status==='approved'?'✓ Этап утверждён':stage.status==='revision'?'↺ Запрошены правки':'⏳ Ожидает вашего решения'}
          </div>
        </div>

        {/* Files */}
        {stage.files && stage.files.length > 0 && (
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:12,fontWeight:700,color:'#57534e',textTransform:'uppercase',letterSpacing:'.4px',marginBottom:10 }}>Материалы этапа</div>
            <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
              {stage.files.map((f, i) => (
                <div key={i} style={{ display:'flex',alignItems:'center',gap:12,padding:'12px 16px',background:'#f5f5f4',borderRadius:10,border:'1px solid #e7e5e4' }}>
                  <span style={{ fontSize:22 }}>{f.type==='pdf'?'📄':f.type==='image'?'🖼':'📎'}</span>
                  <div>
                    <div style={{ fontSize:13,fontWeight:600 }}>{f.name}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comments */}
        {stage.comments && stage.comments.length > 0 && (
          <div style={{ marginBottom:20 }}>
            <div style={{ fontSize:12,fontWeight:700,color:'#57534e',textTransform:'uppercase',letterSpacing:'.4px',marginBottom:10 }}>Обсуждение</div>
            {stage.comments.map((c, i) => (
              <div key={i} style={{ padding:'10px 14px',borderRadius:10,marginBottom:6,background:c.from==='designer'?'#fffbeb':'#f0f9ff',border:`1px solid ${c.from==='designer'?'#fde68a':'#bae6fd'}` }}>
                <div style={{ display:'flex',justifyContent:'space-between',marginBottom:3 }}>
                  <span style={{ fontSize:10,fontWeight:700,color:c.from==='designer'?'#92400e':'#0369a1' }}>{c.from==='designer'?'🎨 Дизайнер':'👤 Заказчик'}</span>
                </div>
                <div style={{ fontSize:13,color:'#44403c',lineHeight:1.5 }}>{c.text}</div>
              </div>
            ))}
          </div>
        )}

        {/* Action buttons */}
        {stage.status === 'review' && !mode && (
          <div style={{ display:'flex',gap:10 }}>
            <button onClick={() => setMode('approve')} style={{ flex:1,padding:'16px',borderRadius:14,border:'2px solid #16a34a',background:'#f0fdf4',color:'#166534',fontSize:16,fontWeight:700,cursor:'pointer',fontFamily:'inherit' }}>✓ Утверждаю</button>
            <button onClick={() => setMode('revise')} style={{ flex:1,padding:'16px',borderRadius:14,border:'2px solid #ea580c',background:'#fff7ed',color:'#9a3412',fontSize:16,fontWeight:700,cursor:'pointer',fontFamily:'inherit' }}>↺ Нужны правки</button>
          </div>
        )}

        {mode && (
          <div style={{ marginTop:mode?0:16 }}>
            <div style={{ padding:'20px',borderRadius:14,background:mode==='approve'?'#f0fdf4':'#fff7ed',border:`1px solid ${mode==='approve'?'#bbf7d0':'#fed7aa'}` }}>
              <div style={{ fontSize:14,fontWeight:700,color:mode==='approve'?'#166534':'#9a3412',marginBottom:10 }}>
                {mode==='approve'?'✓ Подтверждение утверждения':'↺ Опишите, что нужно изменить'}
              </div>
              <textarea
                value={comment}
                onChange={e => setComment(e.target.value)}
                placeholder={mode==='approve'?'Комментарий (необязательно)...':'Подробно опишите правки...'}
                style={{ width:'100%',minHeight:80,padding:12,borderRadius:10,border:'1px solid #d6d3d1',fontSize:14,resize:'vertical',fontFamily:'inherit',boxSizing:'border-box' }}
              />
              <div style={{ display:'flex',gap:8,marginTop:12 }}>
                <button onClick={() => handleSubmit(mode)} style={{ padding:'12px 24px',borderRadius:10,border:'none',background:mode==='approve'?'#16a34a':'#ea580c',color:'#fff',fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit' }}>
                  {mode==='approve'?'Подтвердить':'Отправить правки'}
                </button>
                <button onClick={() => { setMode(null); setComment(''); }} style={{ padding:'12px 16px',borderRadius:10,border:'1px solid #d6d3d1',background:'#fff',color:'#78716c',fontSize:14,cursor:'pointer',fontFamily:'inherit' }}>Отмена</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
