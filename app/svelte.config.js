import adapter from '@sveltejs/adapter-cloudflare';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  kit: {
    adapter: adapter({
      // Em `vite dev`, expõe platform.env.DB (D1 local) usando o wrangler.toml
      platformProxy: { configPath: 'wrangler.toml', persist: true }
    })
  }
};

export default config;
