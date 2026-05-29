'use client'
// src/app/settings/page.tsx
import { useState, useEffect } from 'react'
import Sidebar from '@/components/Sidebar'
import { Save, Eye, EyeOff, CheckCircle2, Copy, Webhook, Bot, Database, Shield, Bell } from 'lucide-react'
import { clsx } from 'clsx'

const Section = ({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) => (
  <div className="panel p-6 space-y-5">
    <div className="flex items-center gap-3 pb-4 border-b border-surface-4">
      <div className="w-7 h-7 rounded border border-amber/20 bg-amber/8 flex items-center justify-center">
        <Icon size={14} className="text-amber" />
      </div>
      <div>
        <h2 className="font-display font-700 text-[14px] text-ink tracking-wide">{title}</h2>
      </div>
    </div>
    {children}
  </div>
)

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <label className="section-label text-ink-faint">{label}</label>
    {children}
    {hint && <p className="font-mono text-[10px] text-ink-faint">{hint}</p>}
  </div>
)

const Toggle = ({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) => (
  <div className="flex items-center justify-between p-3 rounded border border-surface-4 hover:border-surface-5 transition-colors">
    <div>
      <div className="text-[13px] text-ink font-medium">{label}</div>
      <div className="font-mono text-[10px] text-ink-faint">{desc}</div>
    </div>
    <button
      onClick={() => onChange(!value)}
      className={clsx(
        'relative w-10 h-5 rounded-full transition-colors duration-200 flex-shrink-0',
        value ? 'bg-amber' : 'bg-surface-4'
      )}
    >
      <span className={clsx(
        'absolute top-0.5 w-4 h-4 rounded-full bg-surface-1 shadow transition-transform duration-200',
        value ? 'translate-x-5' : 'translate-x-0.5'
      )} />
    </button>
  </div>
)

export default function SettingsPage() {
  const [saved,       setSaved]      = useState(false)
  const [showSecret,  setShowSecret] = useState(false)
  const [showTGToken, setShowTG]     = useState(false)
  const [apiUrl,      setApiUrl]     = useState('')
  const [webhookUrl,  setWebhookUrl] = useState('')
  const [copied,      setCopied]     = useState(false)
  const [toggles, setToggles] = useState({
    telegramAlerts: true,
    rateLimit     : true,
    webhookSecret : false,
    autoClose     : false
  })

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
    setApiUrl(url)
    setWebhookUrl(`${url}/webhook/tradingview`)
  }, [])

  const copy = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="ml-52 flex-1 min-w-0">

        <header className="sticky top-0 z-20 flex items-center justify-between px-6 py-3
                            border-b border-surface-4 bg-surface-1/90 backdrop-blur-sm">
          <div>
            <h1 className="font-display font-800 text-xl text-ink tracking-wide">SETTINGS</h1>
            <p className="font-mono text-[10px] text-ink-faint tracking-widest">PLATFORM CONFIGURATION</p>
          </div>
          <button onClick={save} className={clsx('btn', saved ? 'btn-ghost border-bull/30 text-bull-text' : 'btn-amber')}>
            {saved ? <CheckCircle2 size={13} /> : <Save size={13} />}
            {saved ? 'SAVED' : 'SAVE'}
          </button>
        </header>

        <div className="p-6 space-y-4 grid-bg max-w-2xl min-h-[calc(100vh-53px)]">

          {/* Webhook */}
          <Section title="WEBHOOK ENDPOINT" icon={Webhook}>
            <Field label="WEBHOOK URL" hint="Paste this URL into TradingView → Alert → Webhook URL">
              <div className="flex gap-2">
                <input readOnly value={webhookUrl} className="field py-2 text-[12px] text-amber cursor-text" />
                <button onClick={() => copy(webhookUrl)}
                  className={clsx('btn flex-shrink-0 py-2', copied ? 'btn-ghost border-bull/30 text-bull-text' : 'btn-ghost')}>
                  {copied ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </Field>

            <Field label="WEBHOOK SECRET" hint="Set WEBHOOK_SECRET in backend .env — send as header X-Webhook-Secret">
              <div className="relative">
                <input
                  type={showSecret ? 'text' : 'password'}
                  placeholder="your-secret-token"
                  className="field py-2 text-[12px] pr-10"
                />
                <button onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink">
                  {showSecret ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </Field>

            {/* JSON template */}
            <Field label="TRADINGVIEW ALERT MESSAGE TEMPLATE">
              <pre className="bg-surface-0 border border-surface-4 rounded p-4 text-[11px] font-mono text-amber/80 overflow-x-auto leading-relaxed">
{`{
  "symbol"    : "{{ticker}}",
  "signal"    : "BUY",
  "price"     : "{{close}}",
  "timeframe" : "{{interval}}",
  "confidence": "85",
  "sl"        : "{{plot_1}}",
  "tp"        : "{{plot_2}}"
}`}
              </pre>
            </Field>
          </Section>

          {/* Telegram */}
          <Section title="TELEGRAM NOTIFICATIONS" icon={Bot}>
            <Field label="BOT TOKEN" hint="Create a bot via @BotFather — copy the token here">
              <div className="relative">
                <input type={showTGToken ? 'text' : 'password'}
                       placeholder="7123456789:AAH…" className="field py-2 text-[12px] pr-10" />
                <button onClick={() => setShowTG(!showTGToken)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint hover:text-ink">
                  {showTGToken ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </Field>
            <Field label="CHAT IDS" hint="Comma-separated. Get your ID from @userinfobot or @RawDataBot">
              <input placeholder="-1001234567890, 987654321" className="field py-2 text-[12px]" />
            </Field>
            <button className="btn btn-ghost text-[12px]">
              <Bell size={12} /> Send Test Notification
            </button>
          </Section>

          {/* Features */}
          <Section title="FEATURES" icon={Shield}>
            <div className="space-y-2">
              {(Object.entries(toggles) as [keyof typeof toggles, boolean][]).map(([k, v]) => {
                const labels: Record<string, [string, string]> = {
                  telegramAlerts: ['Telegram Alerts', 'Send signal notifications to Telegram'],
                  rateLimit     : ['Rate Limiting', '60 req/min on webhook endpoint'],
                  webhookSecret : ['Webhook Secret Auth', 'Require X-Webhook-Secret header'],
                  autoClose     : ['Auto-close Signals', 'Auto mark as WIN/LOSS when price hits TP/SL']
                }
                return (
                  <Toggle key={k} label={labels[k][0]} desc={labels[k][1]} value={v}
                    onChange={val => setToggles(t => ({ ...t, [k]: val }))} />
                )
              })}
            </div>
          </Section>

          {/* Connection info */}
          <Section title="CONNECTION" icon={Database}>
            <Field label="API URL" hint="Backend API base URL — change via NEXT_PUBLIC_API_URL env var">
              <input readOnly value={apiUrl} className="field py-2 text-[12px] text-amber/80 cursor-text" />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              {['REST API', 'PostgreSQL', 'Webhook'].map(item => (
                <div key={item} className="flex items-center gap-2 p-3 rounded border border-bull/20 bg-bull/5">
                  <CheckCircle2 size={12} className="text-bull-text" />
                  <span className="font-mono text-[10px] text-ink-muted">{item}</span>
                </div>
              ))}
            </div>
          </Section>

          <div className="pb-6" />
        </div>
      </main>
    </div>
  )
}
