# Vendored Liquid Glass UI

Source: https://github.com/bilalgursen/liquid-glass at commit 54339a38f2c8df4fd52243ece1e813cc4eeeaa86 (MIT; see LICENSE).
Only components used by the site and their dependencies are copied. JadeView adapters live in the theme components directory.
Local integrations: repaint for theme changes and throttle backdrop recaptures for fixed navigation; keep sampling overflowing page content after a viewport-height body scrolls out of view; allow a visually hidden Select label. The site stylesheet resets only the native popover border when WebGL draws the rim.
Run npm run glass:css when the vendor source classes change. The generated stylesheet has no Tailwind preflight.
