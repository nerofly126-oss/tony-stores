export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>TONY STORES | Something went wrong</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" href="/tony-stores-symbol.svg" type="image/svg+xml" />
    <style>
      * { box-sizing: border-box; }
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fff; color: #171717; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 34rem; width: 100%; text-align: center; padding: 3rem 2rem; }
      .brand { display: inline-flex; align-items: center; gap: .55rem; margin-bottom: 3.5rem; color: #171717; font-size: 1.15rem; font-weight: 750; letter-spacing: -.04em; text-decoration: none; }
      .brand img { width: 1.8rem; height: 1.8rem; object-fit: contain; }
      .code { margin: 0; color: #1651d8; font-size: clamp(5rem, 18vw, 8rem); font-weight: 800; letter-spacing: -.09em; line-height: .95; }
      h1 { font-size: 1.5rem; margin: 1.2rem 0 .5rem; letter-spacing: -.04em; }
      p { max-width: 25rem; margin: 0 auto 1.5rem; color: #666; }
      .actions { display: flex; gap: .6rem; justify-content: center; flex-wrap: wrap; margin-top: 1.8rem; }
      a, button { min-height: 2.75rem; padding: .65rem 1.15rem; border-radius: 999px; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid #ddd; }
      .primary { border-color: #171717; background: #171717; color: #fff; }
      .secondary { background: #fff; color: #171717; }
    </style>
  </head>
  <body>
    <main class="card">
      <a class="brand" href="/" aria-label="TONY STORES home"><img src="/tony-stores-symbol.svg" alt="" />TONY STORES</a>
      <p class="code" aria-hidden="true">500</p>
      <h1>This page couldn’t load</h1>
      <p>Something went wrong while opening this page. Try again, or return to the TONY STORES homepage.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Try again</button>
        <a class="secondary" href="/">Back to the store</a>
      </div>
    </main>
  </body>
</html>`;
}
