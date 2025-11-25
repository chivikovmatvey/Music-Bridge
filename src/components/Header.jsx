import { Music2 } from 'lucide-react'

export default function Header() {
  return (
    <header className="bg-dark-secondary/80 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-primary to-primary-dark p-3 rounded-2xl">
              <Music2 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-yandex bg-clip-text text-transparent">
                MusicBridge
              </h1>
              <p className="text-sm text-gray-400">
                Перенос музыки из Яндекс.Музыки в Spotify
              </p>
            </div>
          </div>

          <div className="hidden md:flex gap-4">
            <a
              href="https://github.com/chivikovmatvey/Music-bridge"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-white transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </div>
    </header>
  )
}
