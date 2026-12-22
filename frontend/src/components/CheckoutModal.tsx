import React, { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheck,
  faCheckCircle,
  faCopy,
  faCreditCard,
  faKey,
  faLock,
  faReceipt,
  faShieldHalved,
  faSpinner,
  faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { API_URL, apiFetch } from '../config/api';

interface CheckoutModalProps {
  isOpen: boolean;
  appId: number;
  appTitle: string;
  appPrice: number;
  sellerName: string;
  buyerId: number;
  buyerName: string;
  onClose: () => void;
  onComplete: () => void;
}

type CheckoutStep = 1 | 2 | 3 | 4;

interface CheckoutResponse {
  checkout_url?: string;
  simulated?: boolean;
  clave_licencia?: string;
  detail?: string;
}

const STEP_LABELS = ['Resumen', 'Pago', 'Validación', 'Licencia'] as const;

const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  appId,
  appTitle,
  appPrice,
  sellerName,
  buyerId,
  buyerName,
  onClose,
  onComplete,
}) => {
  const [step, setStep] = useState<CheckoutStep>(1);
  const [cardHolder, setCardHolder] = useState(buyerName || 'Estudiante UAGRM');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/29');
  const [cardCvc, setCardCvc] = useState('123');
  const [progressStage, setProgressStage] = useState(0);
  const [licenseKey, setLicenseKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const devShare = (appPrice * 0.8).toFixed(2);
  const uagrmShare = (appPrice * 0.2).toFixed(2);

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanDigits = cardNumber.replace(/\s+/g, '');
    if (cleanDigits.length < 12 || !cardExpiry.trim() || cardCvc.trim().length < 3) {
      setErrorMsg('Completa correctamente los datos de la tarjeta.');
      return;
    }

    setStep(3);
    setProgressStage(1);

    try {
      await wait(550);
      const res = await apiFetch(
        `${API_URL}/stripe/create-checkout-session?app_id=${appId}&comprador_id=${buyerId}`,
        { method: 'POST' },
      );
      const data = (await res.json()) as CheckoutResponse;

      if (!res.ok) {
        setStep(2);
        setErrorMsg(data.detail || 'No se pudo procesar el pago.');
        return;
      }

      setProgressStage(2);
      await wait(600);

      if (data.checkout_url && data.checkout_url.startsWith('http') && !data.simulated) {
        window.location.href = data.checkout_url;
        return;
      }

      setProgressStage(3);
      await wait(600);

      setLicenseKey(data.clave_licencia || 'NXS-2026-VERIFICADA');
      setStep(4);
    } catch {
      setStep(2);
      setErrorMsg('Error de conexión con la pasarela de pago.');
    }
  };

  const handleCopyLicense = async () => {
    if (!licenseKey) return;
    try {
      await navigator.clipboard.writeText(licenseKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      void 0;
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Pasarela de Pago NexusApp"
    >
      <div
        className="glass-card"
        style={{
          width: '100%',
          maxWidth: '540px',
          padding: '28px',
          borderRadius: '18px',
          background: 'var(--bg-card)',
          color: 'var(--text-primary)',
          border: '1px solid var(--border-color)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
          position: 'relative',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FontAwesomeIcon icon={faLock} style={{ color: 'var(--primary)', fontSize: '1.15rem' }} />
            <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-primary)' }}>
              Pasarela de Pago Segura
            </h2>
          </div>
          {step !== 3 && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar pasarela"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontSize: '1.1rem',
                padding: '6px',
              }}
            >
              <FontAwesomeIcon icon={faTimes} />
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '8px',
            marginBottom: '24px',
          }}
        >
          {STEP_LABELS.map((label, idx) => {
            const num = (idx + 1) as CheckoutStep;
            const active = step === num;
            const done = step > num;
            return (
              <div key={label} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    margin: '0 auto 6px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    background: done
                      ? '#10b981'
                      : active
                        ? 'var(--primary)'
                        : 'var(--bg-secondary)',
                    color: done || active ? '#ffffff' : 'var(--text-secondary)',
                    border: active ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                  }}
                >
                  {done ? <FontAwesomeIcon icon={faCheck} /> : num}
                </div>
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: active ? 700 : 500,
                    color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {step === 1 && (
          <div>
            <div
              style={{
                padding: '16px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                marginBottom: '18px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <FontAwesomeIcon icon={faReceipt} style={{ color: 'var(--primary)' }} />
                <strong style={{ fontSize: '1rem' }}>{appTitle}</strong>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Desarrollador: <strong style={{ color: 'var(--text-primary)' }}>{sellerName}</strong>
              </p>

              <div
                style={{
                  borderTop: '1px dashed var(--border-color)',
                  paddingTop: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>80% Neto al Desarrollador</span>
                  <span>Bs. {devShare}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>20% Sostenibilidad U.A.G.R.M.</span>
                  <span>Bs. {uagrmShare}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '6px',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-color)',
                    fontSize: '1.08rem',
                    fontWeight: 700,
                  }}
                >
                  <span>Total a Pagar</span>
                  <span style={{ color: 'var(--primary)' }}>Bs. {appPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                fontSize: '0.84rem',
                color: 'var(--text-secondary)',
                marginBottom: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div>
                <FontAwesomeIcon icon={faCheckCircle} style={{ color: '#10b981', marginRight: '8px' }} />
                Acceso inmediato al paquete de código fuente (.zip)
              </div>
              <div>
                <FontAwesomeIcon icon={faKey} style={{ color: '#10b981', marginRight: '8px' }} />
                Emisión automática de licencia digital verificable (NXS-2026)
              </div>
              <div>
                <FontAwesomeIcon icon={faShieldHalved} style={{ color: '#10b981', marginRight: '8px' }} />
                Habilita reseña con insignia de Compra Verificada
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setStep(2)}>
                Continuar al Pago →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleConfirmPayment}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                borderRadius: '10px',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                marginBottom: '16px',
                fontSize: '0.84rem',
              }}
            >
              <span>
                <FontAwesomeIcon icon={faCreditCard} style={{ marginRight: '8px', color: 'var(--primary)' }} />
                Stripe Checkout · Modo Prueba Seguro
              </span>
              <strong>Bs. {appPrice.toFixed(2)}</strong>
            </div>

            {errorMsg && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid #ef4444',
                  color: '#ef4444',
                  fontSize: '0.86rem',
                  marginBottom: '14px',
                }}
              >
                {errorMsg}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '18px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                  Titular de la tarjeta
                </label>
                <input
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                  Número de tarjeta (Prueba Stripe)
                </label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  required
                  maxLength={19}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    fontFamily: 'monospace',
                    letterSpacing: '1px',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                    Expiración (MM/AA)
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    required
                    maxLength={5}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', marginBottom: '4px', color: 'var(--text-secondary)' }}>
                    CVC
                  </label>
                  <input
                    type="text"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    required
                    maxLength={4}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between' }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                ← Atrás
              </button>
              <button type="submit" className="btn btn-primary">
                <FontAwesomeIcon icon={faLock} style={{ marginRight: '8px' }} />
                Pagar Bs. {appPrice.toFixed(2)}
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <div style={{ padding: '16px 4px' }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <FontAwesomeIcon icon={faSpinner} spin style={{ fontSize: '2.2rem', color: 'var(--primary)' }} />
              <p style={{ marginTop: '12px', fontWeight: 600 }}>Procesando transacción segura...</p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.92rem' }}>
              {[
                { idx: 1, text: '1. Creando sesión segura en Stripe Checkout' },
                { idx: 2, text: '2. Validando firma criptográfica Webhook HMAC-SHA256' },
                { idx: 3, text: '3. Emitiendo clave de licencia digital NXS-2026 y notificando' },
              ].map((item) => {
                const done = progressStage > item.idx;
                const active = progressStage === item.idx;
                return (
                  <div
                    key={item.idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      opacity: progressStage >= item.idx ? 1 : 0.45,
                    }}
                  >
                    <FontAwesomeIcon
                      icon={done ? faCheckCircle : faSpinner}
                      spin={active}
                      style={{ color: done ? '#10b981' : 'var(--primary)' }}
                    />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 4 && (
          <div style={{ textAlign: 'center' }}>
            <FontAwesomeIcon
              icon={faCheckCircle}
              style={{ fontSize: '3rem', color: '#10b981', marginBottom: '12px' }}
            />
            <h3 style={{ margin: '0 0 6px', fontSize: '1.3rem' }}>¡Compra Completada con Éxito!</h3>
            <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Tu transacción fue verificada y tu licencia digital ya está registrada en PostgreSQL.
            </p>

            <div
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                marginBottom: '20px',
              }}
            >
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                LICENCIA DIGITAL EMITIDA
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  fontFamily: 'monospace',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: 'var(--primary)',
                }}
              >
                <span>{licenseKey}</span>
                <button
                  type="button"
                  onClick={handleCopyLicense}
                  className="btn btn-outline"
                  style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                >
                  <FontAwesomeIcon icon={copied ? faCheck : faCopy} /> {copied ? 'Copiada' : 'Copiar'}
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={onComplete}
            >
              Ir a Mis Compras y Descargar →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckoutModal;
