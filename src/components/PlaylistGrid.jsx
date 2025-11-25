import { Music, User } from 'lucide-react'

export default function PlaylistGrid({ playlists, selectedPlaylists, onTogglePlaylist }) {
  return (
    <div className="mb-8 animate-fade-in">
      <h3 className="text-2xl font-bold text-white mb-4">Выберите плейлисты</h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {playlists.map((playlist, index) => {
          const isSelected = selectedPlaylists.includes(playlist.id)

          return (
            <div
              key={playlist.id}
              onClick={() => onTogglePlaylist(playlist.id)}
              className={`glass-card cursor-pointer transition-all duration-200 hover:scale-105 ${
                isSelected ? 'ring-2 ring-primary bg-primary/10' : ''
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="mt-1 w-5 h-5 rounded border-gray-600 text-primary focus:ring-primary cursor-pointer"
                />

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
            </div>
          )
        })}
      </div>
    </div>
  )
}
