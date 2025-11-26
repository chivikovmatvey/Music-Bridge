import { useState, useEffect } from 'react'
import Header from './components/Header'
import YandexConnect from './components/YandexConnect'
import SpotifyConnect from './components/SpotifyConnect'
import PlaylistGrid from './components/PlaylistGrid'
import TransferSection from './components/TransferSection'
import ProgressBar from './components/ProgressBar'
import Results from './components/Results'
import { toast, Toaster } from './components/Toast'

function App() {
  const [state, setState] = useState({
    yandex: {
      connected: false,
      playlistKind: null,
      playlistOwner: null,
      userId: null,
      playlists: []
    },
    spotify: {
      connected: false,
      clientId: null,
      clientSecret: null,
      sessionId: null,
      userId: null
    },
    transfer: {
      inProgress: false,
      playlistSettings: {},
      progress: 0,
      current: 0,
      total: 0,
      transferred: 0,
      failed: 0,
      currentTrack: ''
    }
  })

  const [showProgress, setShowProgress] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    try {
      const savedState = localStorage.getItem('musicBridgeState')
      if (savedState) {
        const parsed = JSON.parse(savedState)

        if (parsed.transfer && Array.isArray(parsed.transfer.selectedPlaylists)) {
          const playlistSettings = {}
          parsed.transfer.selectedPlaylists.forEach(id => {
            playlistSettings[id] = { selected: true, mode: 'liked' }
          })
          parsed.transfer.playlistSettings = playlistSettings
          delete parsed.transfer.selectedPlaylists
        }

        if (!parsed.transfer?.playlistSettings) {
          parsed.transfer = parsed.transfer || {}
          parsed.transfer.playlistSettings = {}
        }

        setState(parsed)
      }
    } catch (error) {
      console.error('Failed to load state from localStorage:', error)
    } finally {
      setIsInitialized(true)
    }
  }, [])

  useEffect(() => {
    if (!isInitialized) return

    const hash = window.location.hash.substring(1)
    if (hash) {
      const params = new URLSearchParams(hash)
      const sessionId = params.get('session')
      const success = params.get('success')

      if (sessionId && success === 'true') {
        setState(prev => ({
          ...prev,
          spotify: {
            ...prev.spotify,
            sessionId,
            connected: true
          }
        }))
        toast.success('Spotify успешно подключен!')
        window.history.replaceState(null, null, window.location.pathname)
      }
    }
  }, [isInitialized])

  useEffect(() => {
    if (!isInitialized) return

    try {
      localStorage.setItem('musicBridgeState', JSON.stringify(state))
    } catch (error) {
      console.error('Failed to save state to localStorage:', error)
    }
  }, [state, isInitialized])

  const updateYandex = (updates) => {
    setState(prev => ({
      ...prev,
      yandex: { ...prev.yandex, ...updates }
    }))
  }

  const updateSpotify = (updates) => {
    setState(prev => ({
      ...prev,
      spotify: { ...prev.spotify, ...updates }
    }))
  }

  const updateTransfer = (updates) => {
    setState(prev => ({
      ...prev,
      transfer: { ...prev.transfer, ...updates }
    }))
  }

  const togglePlaylist = (playlistId) => {
    setState(prev => {
      const settings = prev.transfer.playlistSettings
      const isSelected = settings[playlistId]?.selected

      return {
        ...prev,
        transfer: {
          ...prev.transfer,
          playlistSettings: {
            ...settings,
            [playlistId]: {
              selected: !isSelected,
              mode: settings[playlistId]?.mode || 'liked'
            }
          }
        }
      }
    })
  }

  const setPlaylistMode = (playlistId, mode) => {
    setState(prev => {
      const settings = prev.transfer.playlistSettings

      return {
        ...prev,
        transfer: {
          ...prev.transfer,
          playlistSettings: {
            ...settings,
            [playlistId]: {
              ...settings[playlistId],
              mode
            }
          }
        }
      }
    })
  }

  const bothConnected = state.yandex.connected && state.spotify.connected

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark via-dark-secondary to-dark">
      <Toaster />

      <Header />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Connection Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <YandexConnect
            state={state.yandex}
            updateState={updateYandex}
          />

          <SpotifyConnect
            state={state.spotify}
            updateState={updateSpotify}
          />
        </div>

        {/* Playlists */}
        {state.yandex.playlists.length > 0 && (
          <PlaylistGrid
            playlists={state.yandex.playlists}
            playlistSettings={state.transfer.playlistSettings}
            onTogglePlaylist={togglePlaylist}
            onSetPlaylistMode={setPlaylistMode}
          />
        )}

        {/* Transfer Section */}
        {bothConnected && Object.values(state.transfer.playlistSettings).some(s => s.selected) && (
          <TransferSection
            state={state}
            updateTransfer={updateTransfer}
            setShowProgress={setShowProgress}
            setShowResults={setShowResults}
          />
        )}

        {/* Progress */}
        {showProgress && (
          <ProgressBar transfer={state.transfer} />
        )}

        {/* Results */}
        {showResults && (
          <Results
            transferred={state.transfer.transferred}
            failed={state.transfer.failed}
            total={state.transfer.total}
            playlistCount={Object.values(state.transfer.playlistSettings).filter(s => s.selected).length}
          />
        )}
      </main>
    </div>
  )
}

export default App
