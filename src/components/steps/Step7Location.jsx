import { useState } from 'react'
import { MapPin, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import StepLayout from '../StepLayout'

export default function Step7Location({ formData, updateFormData, goNext, goBack }) {
  const [geoStatus, setGeoStatus] = useState('idle') // idle | loading | success | denied
  const [geoError, setGeoError]   = useState('')
  const [address, setAddress]     = useState(formData.location?.address || '')

  const requestGeo = () => {
    if (!navigator.geolocation) {
      setGeoStatus('denied')
      setGeoError('Tu navegador no soporta geolocalización. Por favor escribe tu dirección abajo.')
      return
    }
    setGeoStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        updateFormData('location', { type: 'gps', coords, address })
        setGeoStatus('success')
      },
      (err) => {
        const msgs = {
          [err.PERMISSION_DENIED]:    '¡Sin problema! Escribe tu colonia y delegación abajo para verificar si tenemos cobertura en tu zona.',
          [err.POSITION_UNAVAILABLE]: 'No pudimos obtener tu ubicación. Escribe tu dirección para continuar.',
          [err.TIMEOUT]:              'La solicitud tardó demasiado. Por favor escribe tu dirección abajo.',
        }
        setGeoStatus('denied')
        setGeoError(msgs[err.code] || '¡Sin problema! Escribe tu dirección para continuar.')
      },
      { timeout: 10000, maximumAge: 60000 }
    )
  }

  const handleAddressChange = (val) => {
    setAddress(val)
    updateFormData('location', {
      type:    geoStatus === 'success' ? 'gps' : 'manual',
      coords:  formData.location?.coords || null,
      address: val,
    })
  }

  const canContinue = geoStatus === 'success' || address.trim().length > 3

  return (
    <StepLayout
      onBack={goBack}
      title="¿A dónde enviamos a nuestro estilista?"
      subtitle="Cubrimos CDMX, Estado de México y Querétaro"
    >
      {/* GPS button */}
      <button
        onClick={requestGeo}
        disabled={geoStatus === 'loading' || geoStatus === 'success'}
        className={`w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-semibold text-sm transition-all duration-200 active:scale-95 ${
          geoStatus === 'success'
            ? 'bg-green-50 border-2 border-green-400 text-green-700 cursor-default'
            : geoStatus === 'loading'
            ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-600 cursor-wait'
            : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200'
        }`}
      >
        {geoStatus === 'loading'  && <Loader2      size={18} className="animate-spin" />}
        {geoStatus === 'success'  && <CheckCircle2  size={18} className="text-green-500" />}
        {geoStatus !== 'loading' && geoStatus !== 'success' && <MapPin size={18} />}
        {geoStatus === 'success'
          ? '📍 Ubicación obtenida correctamente'
          : geoStatus === 'loading'
          ? 'Obteniendo ubicación…'
          : '📍 Usar mi ubicación actual'}
      </button>

      {/* Error message */}
      {geoStatus === 'denied' && (
        <div className="flex items-start gap-2.5 mt-3 p-3.5 bg-red-50 border border-red-200 rounded-xl fade-up">
          <AlertCircle size={16} className="flex-shrink-0 text-red-400 mt-0.5" />
          <p className="text-sm text-red-600 leading-snug">{geoError}</p>
        </div>
      )}

      {/* Divider */}
      <div className="flex items-center gap-3 my-4">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400 font-medium">o escribe tu dirección</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* Manual address */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5">
          Colonia, delegación o municipio
        </label>
        <textarea
          value={address}
          onChange={e => handleAddressChange(e.target.value)}
          placeholder="Ej: Polanco, Av. Presidente Masaryk 123, CDMX"
          rows={3}
          maxLength={150}
          className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-emerald-500 focus:shadow-md focus:shadow-emerald-100 outline-none resize-none text-sm text-gray-700 placeholder-gray-300 transition-all duration-200"
        />
      </div>

      <button
        onClick={goNext}
        disabled={!canContinue}
        className={`mt-4 w-full py-3.5 rounded-xl font-bold text-base transition-all duration-200 active:scale-95 ${
          canContinue
            ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-200'
            : 'bg-gray-100 text-gray-300 cursor-not-allowed'
        }`}
      >
        Ver mi presupuesto →
      </button>
    </StepLayout>
  )
}
