import { Music, User, Check, Heart, List } from 'lucide-react'

export default function PlaylistGrid({ playlists, playlistSettings, onTogglePlaylist, onSetPlaylistMode }) {
  return (
    <div className="mb-8 animate-fade-in">
      <h3 className="text-2xl font-bold text-white mb-4">Выберите плейлисты</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {playlists.map((playlist, index) => {
          const settings = playlistSettings[playlist.id] || { selected: false, mode: 'liked' }
          const isSelected = settings.selected

          return (
            <div
              key={playlist.id}
              className={`glass-card transition-all duration-200 ${
                isSelected ? 'ring-2 ring-primary bg-primary/10' : ''
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex flex-col gap-3">
                {/* Header with checkbox and cover */}
                <div
                  className="flex items-start gap-3 cursor-pointer"
                  onClick={() => onTogglePlaylist(playlist.id)}
                >
                  {/* Custom Checkbox */}
                  <div className="relative mt-1">
                    <div className={`w-6 h-6 rounded-lg border-2 transition-all duration-200 flex items-center justify-center ${
                      isSelected
                        ? 'bg-primary border-primary'
                        : 'border-gray-600 hover:border-gray-500'
                    }`}>
                      {isSelected && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                    </div>
                  </div>

                  {playlist.coverUrl && (
                    <img
                      src={playlist.coverUrl}
                      alt={playlist.name}
                      className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
                    />
                  )}

                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-white text-lg mb-2 truncate">
                      {playlist.name}
                    </h4>

                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <div className="flex items-center gap-1">
                        <Music className="w-4 h-4" />
                        <span>{playlist.trackCount} треков</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        <span className="truncate">{playlist.owner}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Mode selector - только если выбран */}
                {isSelected && (
                  <div className="flex gap-2 pt-2 border-t border-gray-700">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onSetPlaylistMode(playlist.id, 'liked')
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        settings.mode === 'liked'
                          ? 'bg-primary text-white'
                          : 'bg-dark-tertiary text-gray-400 hover:bg-dark-secondary hover:text-gray-300'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      <span>Любимые</span>
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onSetPlaylistMode(playlist.id, 'playlist')
                      }}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                        settings.mode === 'playlist'
                          ? 'bg-primary text-white'
                          : 'bg-dark-tertiary text-gray-400 hover:bg-dark-secondary hover:text-gray-300'
                      }`}
                    >
                      <List className="w-4 h-4" />
                      <span>Плейлист</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
