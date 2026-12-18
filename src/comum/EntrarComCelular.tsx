import { useState } from 'react'
import { celularE164, celularValido, mensagemDeErro, supabase } from '../lib/supabase'

/** Pede o celular, manda o código (WhatsApp/SMS pelo Supabase) e confirma. */
export default function EntrarComCelular({
  textoBotao = 'Receber código',
  onEntrou,
  extra,
}: {
  textoBotao?: string
  onEntrou: () => void
  extra?: React.ReactNode
}) {
  const [fone, setFone] = useState('')
  const [codigo, setCodigo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function enviar() {
    setErro('')
    setOcupado(true)
    const { error } = await supabase.auth.signInWithOtp({ phone: celularE164(fone) })
    setOcupado(false)
    if (error) return setErro(mensagemDeErro(error))
    setEnviado(true)
  }

  async function confirmar() {
    setErro('')
    setOcupado(true)
    const { error } = await supabase.auth.verifyOtp({ phone: celularE164(fone), token: codigo.replace(/\D/g, ''), type: 'sms' })
    setOcupado(false)
    if (error) return setErro(mensagemDeErro(error))
    onEntrou()
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <label className="campo">
        Celular com WhatsApp
        <input inputMode="tel" autoComplete="tel" placeholder="(51) 9 0000-0000" value={fone} disabled={enviado} onChange={(e) => setFone(e.target.value)} />
      </label>
      {extra}
      {enviado && (
        <>
          <div className="aviso info">Enviamos um código de 6 números para o seu celular.</div>
          <label className="campo">
            Código
            <input className="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          </label>
        </>
      )}
      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      {!enviado ? (
        <button className="btn" disabled={!celularValido(fone) || ocupado} onClick={enviar}>
          {ocupado ? 'Enviando…' : textoBotao}
        </button>
      ) : (
        <>
          <button className="btn" disabled={codigo.replace(/\D/g, '').length !== 6 || ocupado} onClick={confirmar}>
            {ocupado ? 'Conferindo…' : 'Confirmar'}
          </button>
          <button className="btn-contorno" onClick={() => { setEnviado(false); setCodigo('') }}>Trocar número</button>
        </>
      )}
    </div>
  )
}
