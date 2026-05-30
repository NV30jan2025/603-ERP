export default function manifest() {
  return {
    name: 'Workved ERP Portal',
    short_name: 'Workved ERP',
    description: 'Workved ERP Portal - Operational Interface',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      {
        src: '/workved-logo.webp',
        sizes: 'any',
        type: 'image/webp',
        purpose: 'maskable',
      },
      {
        src: '/workved-logo.webp',
        sizes: '192x192',
        type: 'image/webp',
      },
      {
        src: '/workved-logo.webp',
        sizes: '512x512',
        type: 'image/webp',
      },
    ],
  }
}
