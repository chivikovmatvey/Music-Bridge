import { CheckCircle2, XCircle, BarChart3 } from 'lucide-react'

export default function Results({ transferred, failed, total, playlistCount }) {
  const successRate = total > 0 ? Math.round((transferred / total) * 100) : 0

  return (
    <div className="glass-card animate-fade-in">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/20 rounded-full mb-4">
          <CheckCircle2 className="w-10 h-10 text-primary" />
        </div>
        <h3 className="text-3xl font-bold text-white mb-2">
          Перенос завершен!
        </h3>
        <p className="text-gray-400">
          Результаты переноса из {playlistCount} {playlistCount === 1 ? 'плейлиста' : 'плейлистов'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-dark-tertiary rounded-xl p-6 text-center">
          <CheckCircle2 className="w-8 h-8 text-primary mx-auto mb-2" />
          <div className="text-3xl font-bold text-primary mb-1">{transferred}</div>
          <div className="text-sm text-gray-400">Успешно добавлено</div>
        </div>

        <div className="bg-dark-tertiary rounded-xl p-6 text-center">
          <XCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
          <div className="text-3xl font-bold text-red-400 mb-1">{failed}</div>
          <div className="text-sm text-gray-400">Не найдено</div>
        </div>

        <div className="bg-dark-tertiary rounded-xl p-6 text-center">
          <BarChart3 className="w-8 h-8 text-blue-400 mx-auto mb-2" />
          <div className="text-3xl font-bold text-blue-400 mb-1">{successRate}%</div>
          <div className="text-sm text-gray-400">Успешность</div>
        </div>
      </div>

      <div className="mt-6 bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
        <p className="text-blue-200 text-sm text-center">
          <strong>Готово!</strong> Проверьте ваши "Любимые треки" в Spotify
        </p>
      </div>
    </div>
  )
}
