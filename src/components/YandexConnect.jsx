import { useState } from 'react'
import { Link, CheckCircle2 } from 'lucide-react'
import { toast } from './Toast'

export default function YandexConnect({ state, updateState }) {
  const [playlistUrl, setPlaylistUrl] = useState('')
  const [loading, setLoading] = useState(false)

  const handleConnect = async () => {
    if (!playlistUrl) {
      toast.error('Пожалуйста, вставьте ссылку на плейлист')
      return
    }

    setLoading(true)

    try {
      let playlistOwner = null
      let playlistKind = null

      if (playlistUrl) {
        const urlMatch = playlistUrl.match(/playlists\/([^?]+)/)
        if (!urlMatch) {
          throw new Error('Неверный формат ссылки на плейлист')
        }

        const playlistId = urlMatch[1]

        if (playlistId.startsWith('lk.') || playlistId.startsWith('ks.') || playlistId.startsWith('special.')) {
          const resolveResponse = await fetch('/api/yandex/playlist/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: playlistUrl })
          })

          if (!resolveResponse.ok) {
            const errorData = await resolveResponse.json()
            throw new Error('Не удалось определить плейлист из ссылки: ' + (errorData.details || errorData.error))
          }

          const resolveData = await resolveResponse.json()
          playlistOwner = resolveData.owner
          playlistKind = resolveData.playlistId

          if (resolveData.coverUrl) {
            state.tempCoverUrl = resolveData.coverUrl
          }
        }
        else if (playlistId.includes('.')) {
          const parts = playlistId.split('.')
          playlistOwner = parts[0]
          playlistKind = parts.slice(1).join('.')
        }
        else if (playlistId.match(/^[0-9a-f-]{36}$/i)) {
          const resolveResponse = await fetch('/api/yandex/playlist/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: playlistUrl })
          })

          if (!resolveResponse.ok) {
            const errorData = await resolveResponse.json()
            throw new Error('Не удалось определить плейлист из ссылки: ' + (errorData.details || errorData.error))
          }

          const resolveData = await resolveResponse.json()
          playlistOwner = resolveData.owner
          playlistKind = resolveData.playlistId

          if (resolveData.coverUrl) {
            state.tempCoverUrl = resolveData.coverUrl
          }
        }
        else {
          playlistKind = playlistId
        }
      }

      const response = await fetch('/api/yandex/playlist/public', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playlistId: playlistKind, owner: playlistOwner })
      })

      if (!response.ok) {
        throw new Error('Не удалось загрузить плейлист')
      }

      const data = await response.json()

      const newPlaylist = {
        id: playlistKind,
        name: data.title || 'Плейлист',
        trackCount: data.trackCount || 0,
        owner: data.owner?.name || playlistOwner,
        playlistKind,
        playlistOwner,
        coverUrl: state.tempCoverUrl || data.coverUrl || null
      }

      delete state.tempCoverUrl

      const existingPlaylist = state.playlists.find(p => p.id === playlistKind)
      if (existingPlaylist) {
        toast.warning('Этот плейлист уже добавлен')
        setLoading(false)
        setPlaylistUrl('')
        return
      }

      updateState({
        connected: true,
        playlistKind,
        playlistOwner,
        userId: playlistOwner || state.userId,
        playlists: [...state.playlists, newPlaylist]
      })

      setPlaylistUrl('')

      toast.success(`Плейлист "${newPlaylist.name}" добавлен!`)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass-card animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            Яндекс.Музыка
            {state.connected && (
              <CheckCircle2 className="w-6 h-6 text-primary" />
            )}
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            {state.connected ? 'Подключено' : 'Вставьте ссылку на плейлист'}
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Ссылка на плейлист
          </label>
          <input
            type="text"
            value={playlistUrl}
            onChange={(e) => setPlaylistUrl(e.target.value)}
            placeholder="https://music.yandex.ru/playlists/..."
            className="input-field"
            disabled={loading}
          />
          <p className="text-gray-500 text-xs mt-2">
            Поддерживаются: любимые треки, публичные плейлисты
          </p>
        </div>

        <button
          onClick={handleConnect}
          disabled={loading || !playlistUrl}
          className="btn-primary w-full flex items-center justify-center gap-2"
        >
          <Link className="w-5 h-5" />
          {loading ? 'Подключение...' : state.playlists.length > 0 ? 'Добавить плейлист' : 'Подключить Яндекс.Музыку'}
        </button>
      </div>

      {state.playlists.length > 0 && (
        <div className="space-y-4 mt-4">
          <div className="bg-dark-tertiary rounded-xl p-4">
            <p className="text-gray-300">
              <span className="text-gray-400">Плейлистов добавлено:</span>{' '}
              <span className="font-medium text-primary">{state.playlists.length}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
