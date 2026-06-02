import { MessageCircle, MapPin, Scissors, Droplets, Ruler, Thermometer, Lock } from 'lucide-react'
import CoolDogLogo from '../CoolDogLogo'

function buildWhatsAppLink(formData, total) {
  const { petName, size, coatType, bathType, cutStyle, temperament, location } = formData

  let locationText = 'No especificada'
  if (location?.type === 'gps' && location?.coords) {
    locationText = `https://maps.google.com/?q=${location.coords.lat},${location.coords.lng}`
  } else if (location?.address?.trim()) {
    locationText = location.address.trim()
  }

  const cutLine = cutStyle?.trim()
    ? `✂️ *Instrucciones de corte:* ${cutStyle.trim()}\n`
    : ''

  const msg =
    `¡Hola Cool Dog! 🐾 Quiero reservar un servicio de grooming.\n\n` +
    `🐶 *Mascota:* ${petName}\n` +
    `📏 *Tamaño:* ${size?.label}\n` +
    `🐾 *Pelaje:* ${coatType?.label}\n` +
    `🛁 *Baño:* ${bathType?.label}\n` +
    cutLine +
    `😊 *Temperamento:* ${temperament?.label}\n` +
    `📍 *Ubicación:* ${locationText}\n\n` +
    `💰 *Inversión estimada:* S/ ${total}.00\n\n` +
    `¡Me gustaría agendar una visita! 😊`

  return `https://wa.me/51963880909?text=${encodeURIComponent(msg)}`
}

const SUMMARY_ITEMS = [
  { icon: Ruler,       key: 'size',        label: 'Tamaño',     getValue: (d) => d.size?.label },
  { icon: Droplets,    key: 'coatType',    label: 'Pelaje',      getValue: (d) => d.coatType?.label },
  { icon: Droplets,    key: 'bathType',    label: 'Baño',        getValue: (d) => d.bathType?.label },
  { icon: Scissors,    key: 'cutStyle',    label: 'Corte',       getValue: (d) => d.cutStyle?.trim() || 'Sin instrucciones' },
  { icon: Thermometer, key: 'temperament', label: 'Temperamento', getValue: (d) => d.temperament?.label },
  { icon: MapPin,      key: 'location',    label: 'Ubicación',   getValue: (d) => {
    if (d.location?.type === 'gps') return '📍 Ubicación GPS obtenida'
    return d.location?.address?.trim() || 'No especificada'
  }},
]

export default function Step8Result({ formData, total }) {
  const whatsappLink = buildWhatsAppLink(formData, total)

  const handleWhatsApp = () => {
    window.open(whatsappLink, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Cyan accent */}
      <div className="h-1.5 bg-gradient-to-r from-cyan-400 via-cyan-500 to-sky-400" />

      {/* Header */}
      <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 px-5 pt-5 pb-6 text-white text-center">
        <div className="flex justify-center mb-3">
          <CoolDogLogo size={72} showBg={false} />
        </div>
        <p className="text-sm font-medium opacity-90 mb-1">¡Listo, {formData.petName}!</p>
        <h2 className="text-2xl font-extrabold">Tu presupuesto está listo 🎉</h2>
        <p className="text-sm opacity-80 mt-1">
          Reserva ahora y el Pet-Truck llegará a tu puerta
        </p>
      </div>

      {/* Price card */}
      <div className="mx-5 -mt-4 bg-white rounded-2xl shadow-lg border border-gray-100 p-5 text-center">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
          Inversión estimada
        </p>
        <p className="text-5xl font-black text-gray-800">
          <span className="text-2xl font-bold text-gray-400 mr-1">S/</span>
          {total}
          <span className="text-2xl font-bold text-gray-400">.00</span>
        </p>
        <p className="text-xs text-gray-400 mt-1.5">
          Precio final puede variar según evaluación en el momento
        </p>
      </div>

      {/* Summary */}
      <div className="px-5 pt-5 pb-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
          Resumen del servicio
        </p>
        <div className="space-y-2">
          {SUMMARY_ITEMS.map(item => {
            const Icon = item.icon
            const value = item.getValue(formData)
            return (
              <div key={item.key} className="flex items-start gap-2.5">
                <div className="flex-shrink-0 w-7 h-7 bg-cyan-50 rounded-lg flex items-center justify-center mt-0.5">
                  <Icon size={13} className="text-cyan-500" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs text-gray-400">{item.label}  </span>
                  <span className="text-sm font-semibold text-gray-700 break-words">{value}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <div className="px-5 pt-4 pb-6">
        <button
          onClick={handleWhatsApp}
          className="w-full flex items-center justify-center gap-2.5 py-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-base shadow-xl shadow-green-200 active:scale-95 transition-all duration-200"
        >
          <MessageCircle size={20} />
          Reservar por WhatsApp
        </button>

        <div className="flex items-center justify-center gap-1.5 mt-3">
          <Lock size={11} className="text-gray-400" />
          <p className="text-xs text-gray-400 text-center">
            Tus datos están seguros. No enviamos spam.
          </p>
        </div>
      </div>
    </div>
  )
}
