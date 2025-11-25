import { useState } from 'react'
import { ArrowRight, Loader2 } from 'lucide-react'
import { toast } from './Toast'

export default function TransferSection({ state, updateTransfer, setShowProgress, setShowResults }) {
  const [isTransferring, setIsTransferring] = useState(false)

  const handleStartTransfer = async () => {
    setIsTransferring(true)
    setShowProgress(true)
    setShowResults(false)

    updateTransfer({
      inProgress: true,
      transferred: 0,
      failed: 0,
      current: 0,
      total: 0
    })

    try {
      const selectedPlaylists = state.yandex.playlists.filter(
        p => state.transfer.selectedPlaylists.includes(p.id)
      )

      let allTracks = []

      for (const playlist of selectedPlaylists) {
        try {
          updateTransfer({
            currentTrack: `Загрузка плейлиста: ${playlist.name}...`
          })

          const response = await fetch('/api/yandex/playlist/public', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              playlistId: playlist.playlistKind,
              owner: playlist.playlistOwner
            })
          })

          if (!response.ok) {
            console.error(`Failed to load playlist ${playlist.name}`)
            continue
          }

          const data = await response.json()
          const playlistTracks = (data.tracks || []).map(track => ({
            name: track.track?.title || track.title || 'Unknown',
            artist: track.track?.artists?.[0]?.name || track.artists?.[0]?.name || 'Unknown Artist',
            album: track.track?.albums?.[0]?.title || track.albums?.[0]?.title || 'Unknown Album',
            id: track.track?.id || track.id,
            playlistName: playlist.name
          }))

          allTracks = allTracks.concat(playlistTracks)
        } catch (error) {
          console.error(`Error loading playlist ${playlist.name}:`, error)
        }
      }

      const uniqueTracks = []
      const seen = new Set()

      for (const track of allTracks) {
        const key = `${track.name.toLowerCase()}-${track.artist.toLowerCase()}`
        if (!seen.has(key)) {
          seen.add(key)
          uniqueTracks.push(track)
        }
      }

      const tracks = uniqueTracks

      updateTransfer({ total: tracks.length })

      const batchSize = 50
      let transferred = 0
      let failed = 0

      for (let i = 0; i < tracks.length; i += batchSize) {
        const batch = tracks.slice(i, Math.min(i + batchSize, tracks.length))
        const spotifyIds = []

        for (const track of batch) {
          try {
            const searchQuery = `track:${track.name} artist:${track.artist}`
            const searchResponse = await fetch('/api/spotify/search', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'session-id': state.spotify.sessionId
              },
              body: JSON.stringify({ query: searchQuery, type: 'track' })
            })

            if (searchResponse.ok) {
              const searchData = await searchResponse.json()
              if (searchData.tracks?.items?.length > 0) {
                spotifyIds.push(searchData.tracks.items[0].id)
                transferred++
              } else {
                failed++
              }
            } else {
              failed++
            }
          } catch (error) {
            console.error('Search error:', error)
            failed++
          }

          updateTransfer({
            current: i + batch.indexOf(track) + 1,
            transferred,
            failed,
            currentTrack: `${track.artist} - ${track.name}`
          })
        }

        if (spotifyIds.length > 0) {
          try {
            await fetch('/api/spotify/me/tracks', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'session-id': state.spotify.sessionId
              },
              body: JSON.stringify({ uris: spotifyIds })
            })
          } catch (error) {
            console.error('Add to liked songs error:', error)
          }
        }

        await new Promise(resolve => setTimeout(resolve, 100))
      }

      updateTransfer({ inProgress: false })
      setShowResults(true)
      toast.success(`Перенос завершен! Добавлено ${transferred} треков`)
    } catch (error) {
      console.error('Transfer error:', error)
      toast.error('Ошибка при переносе треков')
      updateTransfer({ inProgress: false })
    } finally {
      setIsTransferring(false)
    }
  }

  return (
    <div className="glass-card mb-8 animate-fade-in">
      <div className="text-center">
        <h3 className="text-2xl font-bold text-white mb-4">
          Готово к переносу
        </h3>
        <p className="text-gray-400 mb-6">
          Выбрано плейлистов: {state.transfer.selectedPlaylists.length}
        </p>

        <button
          onClick={handleStartTransfer}
          disabled={isTransferring}
          className="btn-primary inline-flex items-center gap-2 text-lg px-8 py-4"
        >
          {isTransferring ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin" />
              Перенос...
            </>
          ) : (
            <>
              Начать перенос
              <ArrowRight className="w-6 h-6" />
            </>
          )}
        </button>
      </div>
    </div>
  )
}
