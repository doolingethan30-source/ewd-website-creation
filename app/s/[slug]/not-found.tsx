/** 404 on a customer's website: plain and unbranded, so it never shows EWD marketing on their site. */
export default function SiteNotFound() {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif', color: '#1a1a1a', background: '#fafafa', textAlign: 'center' }}>
      <div style={{ fontSize: 13, letterSpacing: '.16em', textTransform: 'uppercase', color: '#888' }}>404</div>
      <h1 style={{ margin: '12px 0 8px', fontSize: 32, fontWeight: 600 }}>Page not found</h1>
      <p style={{ margin: 0, color: '#666', maxWidth: 420, lineHeight: 1.5 }}>This page doesn’t exist or may have moved.</p>
      <a href="/" style={{ marginTop: 24, padding: '10px 22px', borderRadius: 999, background: '#1a1a1a', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 15 }}>Back to the home page</a>
    </main>
  );
}
