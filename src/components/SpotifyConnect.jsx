import { useState, useEffect } from 'react'
import { Music, CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from './Toast'

export default function SpotifyConnect({ state, updateState }) {
  const [loading, setLoading] = useState(false)
  const [hasCredentials, setHasCredentials] = useState(false)

  useEffect(() => {
    const checkCredentials = async () => {
      try {
        const response = await fetch('/api/spotify/config')
        const data = await response.json()
        setHasCredentials(data.hasCredentials)

        if (!data.hasCredentials) {
          toast.warning('Spotify credentials не настроены в .env файле')
        }
      } catch (error) {
        console.error('Failed to check credentials:', error)
      }
    }

    checkCredentials()
  }, [])

  const handleConnect = async () => {
    if (!hasCredentials) {
      toast.error('Spotify credentials не настроены. Проверьте .env файл на сервере')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/spotify/config')
      const config = await response.json()

      if (!config.clientId) {
        throw new Error('Client ID не найден на сервере')
      }

      window.location.href = '/api/spotify/login'
    } catch (error) {
      toast.error(error.message)
      setLoading(false)
    }
  }

  return (
    <div className="glass-card animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            Spotify
            {state.connected && (
              <CheckCircle2 className="w-6 h-6 text-primary" />
            )}
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            {state.connected ? 'Подключено' : 'Войдите в свой аккаунт Spotify'}
          </p>
        </div>
      </div>

      {!state.connected ? (
        <div className="space-y-4">
          <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 text-center">
            <Music className="w-12 h-12 text-primary mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-white mb-2">
              Готовы перенести музыку?
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              Нажмите кнопку ниже, чтобы войти в Spotify и начать перенос ваших плейлистов
            </p>
          </div>

          {!hasCredentials && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
              <p className="text-yellow-200 text-sm">
                <strong>⚠️ Внимание:</strong> Spotify credentials не настроены в .env файле.
                Пожалуйста, настройте SPOTIFY_CLIENT_ID и SPOTIFY_CLIENT_SECRET на сервере.
              </p>
            </div>
          )}

          <button
            onClick={handleConnect}
            disabled={loading || !hasCredentials}
            className="btn-primary w-full flex items-center justify-center gap-2 text-lg py-4"
          >
            {loading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Подключение...
              </>
            ) : (
              <>
                <Music className="w-6 h-6" />
                Войти в Spotify
              </>
            )}
          </button>

          <div className="bg-dark-tertiary/50 rounded-xl p-4 text-sm text-gray-400">
            <p className="mb-2">
              <strong className="text-gray-300">ℹ️ Что произойдет дальше:</strong>
            </p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>Вы будете перенаправлены на страницу авторизации Spotify</li>
              <li>Войдите в свой аккаунт Spotify</li>
              <li>Разрешите доступ к вашей библиотеке</li>
              <li>Вернетесь обратно для переноса музыки</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-dark-tertiary rounded-xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-primary/20 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-white font-semibold">Успешно подключено!</p>
                <p className="text-sm text-gray-400">Готовы к переносу музыки</p>
              </div>
            </div>
            <p className="text-gray-300 text-sm">
              <span className="text-gray-400">Session ID:</span>{' '}
              <span className="font-mono text-xs">{state.sessionId?.substring(0, 16)}...</span>
            </p>
          </div>

          <button
            onClick={() => updateState({ connected: false, sessionId: null })}
            className="btn-secondary w-full"
          >
            Переподключить к другому аккаунту
          </button>
        </div>
      )}
    </div>
  )
}
