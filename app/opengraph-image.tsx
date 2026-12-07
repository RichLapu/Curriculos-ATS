import { ImageResponse } from 'next/og';

export const alt = 'ATSBoost AI: otimizador de currículos para sistemas ATS';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  const pillars = ['Score determinístico', 'PT-BR / EN-US', 'PDF + DOCX', 'Carta & LinkedIn'];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background: 'linear-gradient(135deg, #eef2ff 0%, #ffffff 55%, #ecfdf5 100%)',
          color: '#0f172a',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: '#4f46e5',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            A
          </div>
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 700 }}>
            <span>ATS</span>
            <span style={{ color: '#4f46e5' }}>Boost</span>
            <span style={{ marginLeft: 12 }}>AI</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1, maxWidth: 980 }}>
            Seu currículo pronto para passar nos robôs de recrutamento
          </div>
          <div style={{ fontSize: 30, color: '#475569' }}>
            Gupy · Workday · Greenhouse · Lever, sem cadastro e sem banco de dados
          </div>
        </div>

        <div style={{ display: 'flex', gap: 14 }}>
          {pillars.map((label) => (
            <div
              key={label}
              style={{
                display: 'flex',
                padding: '12px 22px',
                whiteSpace: 'nowrap',
                borderRadius: 999,
                background: 'white',
                border: '2px solid #c7d2fe',
                color: '#3730a3',
                fontSize: 24,
                fontWeight: 600,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
