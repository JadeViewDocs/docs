---
title: Window materials
description: How to design with JadeMica, choose a window material, and plan for fallback appearances.
order: 1
group:
  title: "Standards"
  order: -1
---

# Window materials

**Let the wallpaper tint the window without turning it into a picture behind your content.**

JadeMica is JadeView’s dynamic mica material. With a supported live wallpaper, the backdrop responds as the wallpaper changes. Moving the window to a different part of the desktop can change its tint, too. The goal is to carry over the wallpaper’s colors, not to make its pattern readable through the window.

![The same window takes on a cooler or warmer tint at two desktop positions while its content stays the same](/screenshot/jademica-design.en.svg)

*Illustration, not a runtime screenshot. The two windows show the same interface at different desktop positions.*

## When to use JadeMica

JadeMica works best in a window people spend time in, with a visible background surface. A toolbox, for example, can pick up the desktop’s tint in its sidebar while its parameter table, primary controls, and editor sit on a stable surface.

| If you want to | Choose |
| :--- | :--- |
| Let a main window respond to live wallpaper and desktop position | **JadeMica.** Use it for the window backdrop or open space in the sidebar, not where people need to judge exact colors. |
| Pick up the wallpaper’s colors without emphasizing live changes | **System Mica or Mica Alt.** Choose a different mica tone when two surfaces need to be visually distinct. |
| Separate a short-lived menu or flyout from the content behind it | **Acrylic.** It emphasizes what sits behind the surface, rather than serving as a wallpaper tint. |
| Keep tables, long text, color proofs, or dense controls visually stable | **Solid color.** It’s a complete design choice, not a missing effect. |

## Keep material behind the content

- **Use one main material per window.** Let the title bar, sidebar, and content area share the backdrop. Separate them with spacing, dividers, or surface color instead of stacked blur.
- **Give content a stable surface.** Wallpaper can change the mood, but text, selections, and warnings must stay readable. Use steady backgrounds for editors, dense lists, and primary controls. Don’t assume the wallpaper will be light or dark in the right place.
- **Reveal the backdrop selectively.** Make only the areas that should show the material transparent. A fully opaque page hides the backdrop; a fully transparent page can flatten the hierarchy.
- **Don’t use material strength to indicate focus.** Even if you retain the material on an inactive window, show which window receives input through its title, border, or controls.

## Design for the fallback, too

![JadeMica with live wallpaper, the fallback to system Mica or wallpaper colors, and the solid theme color with transparency off](/screenshot/jademica-fallbacks.en.svg)

JadeMica supports live wallpapers from apps such as Wallpaper Engine and Lively. Without usable live wallpaper, Windows 11 22H2 and later use system Mica instead; other supported Windows versions use colors from the system wallpaper. With system transparency turned off, the window uses the theme’s base color. **Layout, hierarchy, and primary actions should survive every fallback.**

Test the same window over the brightest and darkest parts of the wallpaper. Check both light and dark themes, then check the inactive window and turn system transparency off. If text becomes hard to read in any of these states, strengthen the surface behind it rather than choosing a quieter wallpaper.

## Related documentation

- [Window appearance: supported versions and material settings](/en-US/docs/v3api/window/window-appearance#window-backdrop)
- [Corner standards](/en-US/docs/spec/corner-standard)
