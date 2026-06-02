import { MessageCircle, MapPin, Scissors, Droplets, Ruler, Thermometer, Lock } from 'lucide-react'
import PetCareLogo from '../PetCareLogo'

// WhatsApp de PetCare CDMX (+52 55 3706 1610)
const WHATSAPP_NUMBER = '525537061610'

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
    `¡Hola, PetCare! 🐾 Deseo agendar una cita de estética canina.\n\n` +
    `🐶 *Mascota:* ${petName}\n` +
    `📏 *Tamaño:* ${size?.label}\n` +
    `🐾 *Tipo de pelaje:* ${coatType?.label}\n` +
    `🛁 *Servicio de baño:* ${bathType?.label}\n` +
    cutLine +
    `😊 *Temperamento:* ${temperament?.label}\n` +
    `📍 *Dirección:* ${locationText}\n\n` +
    `💰 *Presupuesto estimado:* $${total} MXN\n\n` +
    `Quedo en espera para confirmar la cita. ¡Gracias!`

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`
}

const SUMMARY_ITEMS = [
  { icon: Ruler,       key: 'size',        label: 'Tamaño',        getValue: d => d.size?.label },
  { icon: Droplets,    key: 'coatType',    label: 'Pelaje',         getValue: d => d.coatType?.label },
  { icon: Droplets,    key: 'bathType',    label: 'Baño',           getValue: d => d.bathType?.label },
  { icon: Scissors,    key: 'cutStyle',    label: 'Corte',          getValue: d => d.cutStyle?.trim() || 'Sin instrucciones especiales' },
  { icon: Thermometer, key: 'temperament', label: 'Temperamento',   getValue: d => d.temperament?.label },
  { icon: MapPin,      key: 'location',    label: 'Dirección',      getValue: d => {
    if (d.location?.type === 'gps') return '📍 Ubicación GPS obtenida'
    return d.location?.address?.trim() || 'No especificada'
  }},
]

export default function Step8Result({ formData, total }) {
  const whatsappLink = buildWhatsAppLink(formData, total)

  return (
    <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
      {/* Green accent */}
      <div className="h-1.5 bg-gradient-to-r from-emerald-400 via-emerald-600 to-teal-500" />

      {/* Header */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 px-5 pt-5 pb-6 text-white text-center">
        <div className="flex justify-center mb-3">
          <PetCareLogo size={68} showBg={false} />
        </div>
        <p className="text-sm font-medium opacity-90 mb-1">¡Todo listo, {formData.petName}! 🐾</p>
        <h2 className="text-2xl font-extrabold">Tu presupuesto está listo</h2>
        <p className="text-sm opacity-75 mt-1">
          Agenda tu cita y nuestro estilista va a tu casa
        </p>
      </div>

      {/* Price card */}
      <div className="mx-5 -mt-4 bg-white rounded-2xl shadow-lg border border-gray-100 p-5 text-center">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
          Presupuesto estimado
        </p>
        <p className="text-5xl font-black text-gray-800">
          <span className="text-2xl font-bold text-gray-400 mr-1">$</span>
          {total}
          <span className="text-lg font-semibold text-gray-400 ml-1">MXN</span>
        </p>
        <p className="text-xs text-gray-400 mt-1.5">
          El precio final puede ajustarse según la condición del pelaje al momento del servicio
        </p>
      </div>

      {/* Summary */}
      <div className="px-5 pt-5 pb-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
          Detalle de la cita
        </p>
        <div className="space-y-2.5">
          {SUMMARY_ITEMS.map(item => {
            const Icon = item.icon
            const value = item.getValue(formData)
            return (
              <div key={item.key} className="flex items-start gap-2.5">
                <div className="flex-shrink-0 w-7 h-7 bg-emerald-50 rounded-lg flex items-center justify-center mt-0.5">
                  <Icon size={13} className="text-emerald-500" />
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
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2.5 py-4 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bold text-base shadow-xl shadow-green-200 active:scale-95 transition-all duration-200"
        >
          <MessageCircle size={20} />
          Agendar cita por WhatsApp
        </a>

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
