import { useCallback, useState } from 'react'
import { AdditiveDetail } from '../components/AdditiveDetail'
import { CameraScanner } from '../components/CameraScanner'
import { Button, Card, ExternalLink } from '../components/ui'
import { isVisible } from '../lib/assess'
import { KB } from '../lib/kb'
import { findAdditives } from '../lib/matcher'
import { getProduct, OfflineError, productUrl, type OffProduct } from '../lib/off'
import { NOVA_LABEL, processingOf } from '../lib/processing'
import type { Settings } from '../lib/types'

function ProcessingSummary({ product }: { product: OffProduct }) {
  const proc = processingOf(product)
  if (!proc) return null
  const upf = proc.group === 4
  return (
    <div className={`rounded-lg px-3 py-2 ${upf ? 'bg-info-bg text-info-ink' : 'bg-fine-bg text-fine-ink'}`}>
      <p className="font-semibold">
        {NOVA_LABEL[proc.group]} <span className="font-normal">(NOVA {proc.group}{proc.source === 'estimate' ? ', our estimate' : ''})</span>
      </p>
      {upf && proc.markers.length > 0 && <p className="text-[15px]">Signs of ultra-processing: {proc.markers.join(', ')}.</p>}
    </div>
  )
}

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'notfound'; code: string }
  | { status: 'error'; message: string }
  | { status: 'found'; product: OffProduct }

export function ScanScreen({ settings, online }: { settings: Settings; online: boolean }) {
  const [code, setCode] = useState('')
  const [state, setState] = useState<State>({ status: 'idle' })
  const [camera, setCamera] = useState(false)

  const lookup = async (raw: string) => {
    const clean = raw.replace(/\D/g, '')
    if (clean.length < 8) {
      setState({ status: 'error', message: 'Barcodes are 8 to 14 digits long.' })
      return
    }
    setCode(clean)
    setState({ status: 'loading' })
    try {
      const product = await getProduct(clean)
      setState(product ? { status: 'found', product } : { status: 'notfound', code: clean })
    } catch (e) {
      setState({
        status: 'error',
        message: e instanceof OfflineError ? 'You’re offline. Try again when you have signal.' : 'Couldn’t reach Open Food Facts.',
      })
    }
  }

  const onCode = useCallback((c: string) => {
    setCamera(false)
    void lookup(c)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">Look up a product</h1>
        <p className="text-muted">Scan a barcode in the store, or type the number under it.</p>
      </header>

      {camera ? (
        <CameraScanner onCode={onCode} onClose={() => setCamera(false)} />
      ) : (
        <Button variant="primary" className="w-full py-3 text-lg" disabled={!online} onClick={() => setCamera(true)}>
          <span aria-hidden="true">📷 </span>Scan a barcode
        </Button>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void lookup(code)
        }}
      >
        <label htmlFor="barcode" className="sr-only">
          Barcode number
        </label>
        <input
          id="barcode"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 016000275287"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-card px-3 text-[17px]"
        />
        <Button type="submit" variant="primary" disabled={!online || !code.trim()}>
          Look up
        </Button>
      </form>
      {!online && <p className="text-muted">Product lookups need an internet connection.</p>}

      <ProductResult state={state} settings={settings} />
    </div>
  )
}

function ProductResult({ state, settings }: { state: State; settings: Settings }) {
  if (state.status === 'idle') return null
  if (state.status === 'loading') return <p role="status">Looking it up…</p>
  if (state.status === 'error') return <p role="alert" className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">{state.message}</p>
  if (state.status === 'notfound')
    return (
      <p role="status" className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">
        Open Food Facts doesn’t have barcode {state.code}. Check the ingredient list for the additives listed under About.
      </p>
    )
  const p = state.product
  const matches = findAdditives(KB, p.ingredients, p.additives).filter(
    (m) => m.additive.kind === 'ingredient' && isVisible(m.additive, settings),
  )
  return (
    <Card className="space-y-3" >
      <div role="status">
        <h2 className="text-xl font-semibold">{p.name}</h2>
        {p.brands && <p className="text-muted">{p.brands}</p>}
      </div>
      {!p.ingredients && p.additives.length === 0 ? (
        <p className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">No ingredient data for this product yet. Check the label.</p>
      ) : matches.length ? (
        <>
          <p className="font-semibold text-often-ink">Contains {matches.length === 1 ? 'a flagged additive' : `${matches.length} flagged additives`}:</p>
          <div className="space-y-2">
            {matches.map((m) => (
              <AdditiveDetail key={m.additive.id} additive={m.additive} settings={settings} />
            ))}
          </div>
        </>
      ) : (
        <p className="font-semibold text-fine-ink">No flagged additives found in the listed ingredients.</p>
      )}
      {settings.strictness === 'processed' && <ProcessingSummary product={p} />}
      {p.ingredients && (
        <details>
          <summary className="min-h-11 py-2 font-medium text-brand">Show ingredients</summary>
          <p className="text-[15px] text-muted">{p.ingredients}</p>
        </details>
      )}
      <p className="text-sm text-muted">
        Crowd-sourced data from <ExternalLink href={productUrl(p.code)}>Open Food Facts</ExternalLink>; it may be out of
        date. The label in your hand is the final word.
      </p>
    </Card>
  )
}
