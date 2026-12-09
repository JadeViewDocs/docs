---
title: Corner standards
description: How to use Jade Continuous Corner (JCC) in JadeView windows, menus, and title bars.
order: 0
group:
  title: "Standards"
  order: -1
---

# Corner standards

**Make each window feel like one surface, from its content to its shadow.**

Jade Continuous Corner (JCC) is the standard for custom-drawn Windows corners in JadeView 3.2.1. It gives straight edges a smooth transition into the corner. Window content, the frame, and the shadow follow the same outline. Menus and title bar buttons coordinate with that outline where supported. Apps don't need to draw the curve themselves.

## Choose a preset

Choose based on the window's role before its size. Use the same preset for windows that serve similar purposes. **Start with 8JC if you're unsure.** Use 16JC or 20JC when a floating window needs a more distinct silhouette.

| Preset | Good for | What to look for |
| :--- | :--- | :--- |
| **4JC** | Compact tools and narrow panels | Slight rounding that keeps the boundary clear around dense content. |
| **8JC** | Main windows and everyday settings | A restrained outline that works across an app. |
| **16JC** | Standalone settings and larger floating tools | A more visible corner that can carry through to menus and the rounded title bar overlay. |
| **20JC** | Spacious standalone floating windows | A more distinct silhouette. Leave enough room around the corners and title bar controls. |

![4JC, 8JC, 16JC, and 20JC at the same scale, with enlarged upper-left corners](/screenshot/jcc-window-presets.en.svg)

### Label corners in design handoffs

**JC is the notation for a JCC corner preset: 1JC is neither 1 DIP nor 1 px.** Label designs “JCC 16JC,” not “R16” or “16 px radius.”

At 1× (100% Windows scaling), 1 DIP maps to 1 physical pixel. That relationship does not apply to JC. The preset number is neither a circular radius nor the distance the corner extends along the straight edge. Include both the preset and a reference outline in your handoff.

## Compare JCC with a circular corner

A conventional rounded rectangle joins a straight edge directly to a circular arc of constant radius. JCC eases into the turn, so the transition near each straight edge is more gradual.

![20JC and circular corners overlaid at the same number and with matching starting points, enlarged 5× from 1×](/screenshot/jcc-vs-circular.en.svg)

- **Same number:** Align the top and left edges. Compared with a circular corner of radius 20 DIP, 20JC starts turning farther along both edges and cuts in more at the diagonal.
- **Match where the curves start:** Enlarge the circular corner until both shapes start curving at the same place on the top and left edges. JCC sits closer to the outer corner along the diagonal. The two shapes still don't match.

Use the JCC outline for handoff. Neither the same number nor the same starting points make a circular corner equivalent.

## Compare with the macOS 27 design reference

The purple line follows the window background in the Apple macOS 27 design kit. The comparison uses that design outline, not a measurement of a live macOS window. The top and left edges line up, and both panels enlarge the 1× outlines by 5× without resizing either outline to make it fit the other.

![16JC and 20JC overlaid on the macOS 27 window background reference at 5×](/screenshot/jcc-vs-macos27.en.svg)

In this design sample, 16JC is closer to the Apple reference than 20JC. Neither is an exact match. The comparison is about visible shapes, not a conversion between JC and points.

## Coordinate neighboring surfaces

### Windows, borders, and shadows

Let JadeView own the outer silhouette. Page backgrounds can extend to the edge and let the window clip them. Avoid giving a flush page container a second corner and outer border, which can create a double line or reveal the background underneath. Inset cards and fields can use corner treatments appropriate to those components rather than copying the window preset.

### Menus and submenus

On Windows, popup menus, WebView context menus, and menu bar flyouts inherit the owner window's preset only when it uses **16JC or 20JC**. Submenus use the same preset. With 4JC or 8JC, no eligible owner corner, or no owner window, menus use **12JC**. 12JC is a Windows menu default, not a fifth window preset.

![Windows menus: 12JC by default, or 16JC and 20JC inherited from a window](/screenshot/menu-corner-presets.en.svg)

For example, an 8JC main window opens a 12JC context menu, while a 20JC floating window passes 20JC to its context menu and submenus. A tray menu without an owner uses 12JC.

### Rounded title bar overlay

Floating windows with 16JC or 20JC can use the rounded overlay. It insets the controls so the outermost button's hover fill shares a center with the corresponding window corner. When your page draws the title and background, leave room for the controls and use the remaining blank space as a drag region.

The overlay returns to its regular layout when the title bar is less than **40 DIP** tall, the window is too narrow, or the window has small corners, is snapped, or is maximized. Reserve enough room for the title in both layouts. See [Rounded overlay](/en-US/docs/v3api/window/titlebar-api#rounded-overlay).

![Rounded overlay, concentric outer button hover fill, and page-defined drag region](/screenshot/titlebar-rounded-annotated.en.svg)

## Window states and platforms

| Situation | Expected behavior |
| :--- | :--- |
| Floating Windows window | Uses the selected preset. Without an explicit choice, Windows 11 uses 8JC and Windows 10 uses square corners. |
| Snapped or vertically stretched | Uses square corners while arranged. Returning to a floating state restores the window's preset. |
| Maximized or fullscreen | Don't depend on a floating-window outline. Let page content extend to the available edges. |
| Frameless (`noframe`) | The window preset doesn't apply. Hiding the title bar isn't the same as removing the frame; keep the frame to use native JCC corners. |
| Linux | The Windows window presets don't apply. Linux menus use 10 DIP and don't inherit Windows window presets. |

## Check before shipping

- **Scaling:** Check the design at 100%, then inspect corners, borders, and shadows at 125% or 150%. Look at both bottom corners of a dark window against a light desktop.
- **Layout:** Try the narrowest supported window size. Make sure the title, drag region, and controls still fit when the overlay falls back.
- **State:** Snap, maximize, and restore the window. Check that the page hasn't left an extra rounded edge or a gap.
- **Menus:** Open menus and submenus from 8JC and 20JC windows, then open an ownerless tray menu to check the difference between inherited and default corners.

## Related documentation

- [Set window corners](/en-US/docs/v3api/window/window-api#window-corner-radius)
- [Menu corners follow the owner window](/en-US/docs/v3api/menu/menu-api#menu-corners-follow-the-owner-window)
- [Rounded overlay](/en-US/docs/v3api/window/titlebar-api#rounded-overlay)
