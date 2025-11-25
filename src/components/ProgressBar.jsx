import { Music2 } from 'lucide-react'

export default function ProgressBar({ transfer }) {
  const percentage = transfer.total > 0
    ? Math.round((transfer.current / transfer.total) * 100)
    : 0

  return (
    <div className="glass-card mb-8 animate-fade-in">
      <h3 className="text-xl font-bold text-white mb-4">Прогресс переноса</h3>

      <div className="space-y-4">
        {/* Progress bar */}
        <div className="relative">
          <div className="w-full h-4 bg-dark-tertiary rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary to-primary-dark transition-all duration-300 ease-out relative"
              style={{ width: `${percentage}%` }}
            >
              <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
            </div>
          </div>
          <div className="absolute -top-8 right-0 text-2xl font-bold text-primary">
            {percentage}%
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-dark-tertiary rounded-xl p-3">
            <div className="text-2xl font-bold text-white">{transfer.current}</div>
            <div className="text-sm text-gray-400">Обработано</div>
          </div>

          <div className="bg-dark-tertiary rounded-xl p-3">
            <div className="text-2xl font-bold text-primary">{transfer.transferred}</div>
            <div className="text-sm text-gray-400">Добавлено</div>
          </div>

          <div className="bg-dark-tertiary rounded-xl p-3">
            <div className="text-2xl font-bold text-red-400">{transfer.failed}</div>
            <div className="text-sm text-gray-400">Не найдено</div>
          </div>
        </div>

        {/* Current track */}
        {transfer.currentTrack && (
          <div className="bg-dark-tertiary rounded-xl p-4 flex items-center gap-3">
            <Music2 className="w-5 h-5 text-primary animate-pulse" />
            <div className="flex-1 truncate">
              <div className="text-sm text-gray-400">Сейчас обрабатывается:</div>
              <div className="text-white font-medium truncate">{transfer.currentTrack}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
